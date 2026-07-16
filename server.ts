import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { Configuration, PlaidApi, PlaidEnvironments } from "plaid";

dotenv.config();

// Initialize Gemini API
let ai: GoogleGenAI | null = null;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API initialized successfully.");
  } else {
    console.warn("GEMINI_API_KEY is not configured or is placeholder. AI script drafting will use elegant template fallbacks.");
  }
} catch (e) {
  console.error("Failed to initialize Gemini API:", e);
}

// Lazy-initialized Plaid Client helper
let plaidClient: PlaidApi | null = null;
function getPlaidClient(): PlaidApi {
  if (!plaidClient) {
    const clientId = process.env.PLAID_CLIENT_ID;
    const secret = process.env.PLAID_SECRET;
    if (!clientId || !secret) {
      throw new Error("PLAID_CLIENT_ID and PLAID_SECRET are not configured.");
    }
    const plaidConfig = new Configuration({
      basePath: PlaidEnvironments.sandbox,
      baseOptions: {
        headers: {
          'PLAID-CLIENT-ID': clientId,
          'PLAID-SECRET': secret,
        },
      },
    });
    plaidClient = new PlaidApi(plaidConfig);
  }
  return plaidClient;
}

function isPlaidConfigured(): boolean {
  return !!(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET);
}

const app = express();
const PORT = 3000;

app.use(express.json());

// Persistent JSON Data Store file
const DB_FILE = process.env.VERCEL
  ? path.join("/tmp", "data_store.json")
  : path.join(process.cwd(), "data_store.json");

// Define Initial Database Seed Structure
interface DbSchema {
  users: Record<string, any>;
  linkedAccounts: Record<string, any[]>;
  transactions: Record<string, any[]>;
  subscriptions: Record<string, any[]>;
  alerts: any[];
  feedback?: any[];
  negotiations?: any[];
}

const initialDb: DbSchema = {
  users: {
    "demo-user": {
      id: "demo-user",
      email: "whitegamer5636@gmail.com",
      auth_provider: "email",
      created_at: new Date().toISOString(),
      subscription_tier: "free"
    }
  },
  linkedAccounts: {},
  transactions: {},
  subscriptions: {},
  alerts: [],
  feedback: [],
  negotiations: []
};

// Database utility functions
function loadDb(): DbSchema {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (!parsed.feedback) {
        parsed.feedback = [];
      }
      if (!parsed.negotiations) {
        parsed.negotiations = [];
      }
      return parsed;
    } else if (process.env.VERCEL) {
      // On Vercel, if the /tmp file doesn't exist, load from the read-only workspace copy as seed
      const seedFile = path.join(process.cwd(), "data_store.json");
      if (fs.existsSync(seedFile)) {
        const raw = fs.readFileSync(seedFile, "utf-8");
        const parsed = JSON.parse(raw);
        if (!parsed.feedback) {
          parsed.feedback = [];
        }
        if (!parsed.negotiations) {
          parsed.negotiations = [];
        }
        // Write to /tmp so it can be updated in future requests
        try {
          fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), "utf-8");
        } catch (wErr) {
          console.error("Error writing seed database to /tmp:", wErr);
        }
        return parsed;
      }
    }
  } catch (err) {
    console.error("Error loading database, resetting to initial state:", err);
  }
  saveDb(initialDb);
  return initialDb;
}

function saveDb(data: DbSchema) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving database:", err);
  }
}

// Ensure database file is generated
loadDb();

// Helper: Normalize merchant names to clean strings
function normalizeMerchantName(raw: string): string {
  let cleaned = raw.toUpperCase().trim();
  // Remove trailing numbers and clean formatting (e.g. NETFLIX.COM, NETFLIX 1238, PAYPAL *SPOTIFY)
  cleaned = cleaned.replace(/[\d#*-]/g, "");
  cleaned = cleaned.replace(/\s+/g, " ").trim();

  if (cleaned.includes("NETFLIX")) return "Netflix";
  if (cleaned.includes("SPOTIFY")) return "Spotify";
  if (cleaned.includes("CHATGPT") || cleaned.includes("OPENAI")) return "ChatGPT Plus";
  if (cleaned.includes("CLAUDE") || cleaned.includes("ANTHROPIC")) return "Claude Pro";
  if (cleaned.includes("MIDJOURNEY")) return "Midjourney";
  if (cleaned.includes("PERPLEXITY")) return "Perplexity Pro";
  if (cleaned.includes("CURSOR")) return "Cursor AI";
  if (cleaned.includes("YOUTUBE")) return "YouTube Premium";
  if (cleaned.includes("ADOBE")) return "Adobe Creative Cloud";
  if (cleaned.includes("GYM") || cleaned.includes("EQUINOX") || cleaned.includes("FITNESS")) return "Equinox Fitness";
  if (cleaned.includes("PGE") || cleaned.includes("GAS ELEC") || cleaned.includes("POWER")) return "PG&E Electric";
  if (cleaned.includes("COMCAST") || cleaned.includes("XFINITY")) return "Xfinity Internet";
  if (cleaned.includes("AMAZON PRIME") || cleaned.includes("AMZNPRIME")) return "Amazon Prime";
  if (cleaned.includes("GITHUB")) return "GitHub Copilot";

  // Title case fallback
  return cleaned.charAt(0) + cleaned.slice(1).toLowerCase();
}

// Helper: Categorize merchants based on normalized name
function getMerchantCategory(merchant: string): 'streaming' | 'ai_tools' | 'fitness' | 'utilities' | 'other' {
  const m = merchant.toLowerCase();
  if (["netflix", "spotify", "youtube premium", "amazon prime"].includes(m)) {
    return "streaming";
  }
  if (["chatgpt plus", "claude pro", "midjourney", "perplexity pro", "cursor ai", "github copilot"].includes(m)) {
    return "ai_tools";
  }
  if (["equinox fitness"].includes(m)) {
    return "fitness";
  }
  if (["pg&e electric", "xfinity internet"].includes(m)) {
    return "utilities";
  }
  return "other";
}

// Predefined cancellation guides for common merchants
const CANCELLATION_GUIDES: Record<string, { method: string; instructions: string; url?: string; phone_number?: string; script_tip?: string; is_verified?: boolean; difficulty?: string }> = {
  "Netflix": {
    method: "deep_link",
    instructions: "Cancel membership via Account settings on netflix.com, no phone required.",
    url: "https://www.netflix.com/youraccount",
    difficulty: "Easy",
    is_verified: true,
    script_tip: "Netflix does not offer retention discounts anymore. The process is fully automated. If you are sharing your account, consider switching to an Extra Member slot instead to save money."
  },
  "Spotify": {
    method: "deep_link",
    instructions: "Cancel Premium via Account > Subscription on spotify.com.",
    url: "https://www.spotify.com/account",
    difficulty: "Requires an account visit",
    is_verified: true,
    script_tip: "Spotify often offers 3 months free or a reduced price of $3.99 for 3 months if you click through their cancel warning screens. Keep clicking 'Continue to cancel' until you see their final offer."
  },
  "ChatGPT Plus": {
    method: "deep_link",
    instructions: "Cancel via Settings > My Plan in the ChatGPT app/website.",
    url: "https://chatgpt.com",
    difficulty: "Requires an account visit",
    is_verified: true,
    script_tip: "OpenAI subscriptions are processed through Stripe. Make sure you complete the flow fully in the Stripe checkout portal and get a cancellation confirmation email."
  },
  "Claude Pro": {
    method: "deep_link",
    instructions: "Cancel via Settings > Billing on claude.ai.",
    url: "https://claude.ai",
    difficulty: "Requires an account visit",
    is_verified: true,
    script_tip: "Ensure you cancel before the billing cycle ends. You will retain Claude Pro access until the end of your prepaid period."
  },
  "Midjourney": {
    method: "deep_link",
    instructions: "Cancel via Manage Subscription on the Midjourney website.",
    url: "https://www.midjourney.com/account",
    difficulty: "Requires an account visit",
    is_verified: true,
    script_tip: "Midjourney allows immediate cancellation. If you have used less than 1% of your monthly GPU hours, you may be eligible for a partial refund during the cancel flow."
  },
  "Perplexity Pro": {
    method: "deep_link",
    instructions: "Cancel via Account Settings on perplexity.ai.",
    url: "https://www.perplexity.ai",
    difficulty: "Requires an account visit",
    is_verified: true,
    script_tip: "If you want to keep using the free tier, ensure you cancel at least 24 hours before renewal. Check if you have any active promo credits."
  },
  "Cursor AI": {
    method: "deep_link",
    instructions: "Cancel via Account Settings / Manage Subscription on cursor.com.",
    url: "https://cursor.com/settings",
    difficulty: "Requires an account visit",
    is_verified: true,
    script_tip: "Fast usage queries will be reset to standard speeds immediately. Review your monthly usage metrics before canceling."
  },
  "Equinox Fitness": {
    method: "phone",
    instructions: "Typically require in-person visit or written notice per contract terms. Note that gyms are known for retention friction, making this harder to cancel.",
    phone_number: "866-332-6549",
    difficulty: "Hard",
    is_verified: true,
    script_tip: "Equinox requires a written notice 45 days in advance, so you will likely be charged one more time. Mention relocation (more than 25 miles from any club) or medical reasons to waive the cancellation fee."
  },
  "PG&E Electric": {
    method: "phone",
    instructions: "This is an active utility, not a subscription — dispute the price change instead of cancelling.",
    phone_number: "800-743-5000",
    difficulty: "Requires a call",
    is_verified: true,
    script_tip: "You cannot cancel power, but you can ask about CARE or FERA program discounts (which save up to 35% on electric bills if you meet broad household income thresholds) or request a free home energy audit to reduce consumption."
  },
  "Xfinity Internet": {
    method: "phone",
    instructions: "Requires a phone call to retention line (1-800-XFINITY) or in-app chat. Note that phone cancellation often triggers a retention offer.",
    phone_number: "1-800-XFINITY",
    url: "https://www.xfinity.com/support/contact-us",
    difficulty: "Requires a call",
    is_verified: true,
    script_tip: "Say 'Cancel service' to bypass standard support. When speaking with Retention, mention a competitor's lower price (e.g. Sonic Fiber or T-Mobile 5G Home for $50/mo) and they will almost always renew your introductory rate for another 12 months."
  },
  "Amazon Prime": {
    method: "deep_link",
    instructions: "Go to your Account, click on 'Prime - Manage Membership', and click 'End Membership and Benefits'.",
    url: "https://www.amazon.com/gp/primecentral",
    difficulty: "Requires an account visit",
    is_verified: true,
    script_tip: "Amazon will warn you multiple times and show your usage statistics. If you haven't used any Prime benefits (shipping, prime video) in the current billing cycle, you are eligible for a full refund of your current month/year cost."
  },
  "GitHub Copilot": {
    method: "deep_link",
    instructions: "Go to your GitHub Settings, select 'Billing and plans', scroll down to 'GitHub Copilot', and select 'Keep Copilot' or 'Cancel subscription'.",
    url: "https://github.com/settings/billing",
    difficulty: "Requires an account visit",
    is_verified: true,
    script_tip: "If your employer pays for an enterprise seat, make sure to transition your personal seat to prevent double billing."
  }
};

// Seed transactions for simulated bank accounts
function generateMockTransactions(institution: string): any[] {
  const transactions: any[] = [];
  const now = new Date();
  
  // Define recurring merchant list with raw bank transaction descriptions and pricing histories
  // This will let our algorithm detect recurring charges and spot price increases!
  const recurringTemplates = [
    {
      raw: "Netflix.com Premium #8317",
      baseAmount: 15.49,
      newAmount: 22.99, // Represents a price hike!
      category: "streaming",
      cadence: "monthly",
      day: 5
    },
    {
      raw: "SPOTIFY PREMIUM DEBIT",
      baseAmount: 10.99,
      newAmount: 12.99, // Price hike!
      category: "streaming",
      cadence: "monthly",
      day: 12
    },
    {
      raw: "OPENAI *CHATGPT PLUS",
      baseAmount: 20.00,
      newAmount: 20.00, // No price hike
      category: "ai_tools",
      cadence: "monthly",
      day: 18
    },
    {
      raw: "ANTHROPIC CLAUDE PRO RECURRING",
      baseAmount: 20.00,
      newAmount: 20.00,
      category: "ai_tools",
      cadence: "monthly",
      day: 22
    },
    {
      raw: "MIDJOURNEY INC *MEMBERSHIP",
      baseAmount: 30.00,
      newAmount: 30.00,
      category: "ai_tools",
      cadence: "monthly",
      day: 1
    },
    {
      raw: "CURSOR AI SUBSCRIPTION",
      baseAmount: 20.00,
      newAmount: 10.00, // Price decrease!
      category: "ai_tools",
      cadence: "monthly",
      day: 10
    },
    {
      raw: "PERPLEXITY AI PREMIUM",
      baseAmount: 20.00,
      newAmount: 20.00,
      category: "ai_tools",
      cadence: "monthly",
      day: 28
    },
    {
      raw: "EQUINOX SPORTS CLUB MEMBERSHIP",
      baseAmount: 250.00,
      newAmount: 250.00,
      category: "fitness",
      cadence: "monthly",
      day: 1
    },
    {
      raw: "PG&E BILL PAYMENT UTILITY",
      baseAmount: 85.00, // Fluctuating utility amount
      newAmount: 112.50, // Utilities fluctuate but are detected as utilities subscription
      category: "utilities",
      cadence: "monthly",
      day: 15,
      fluctuating: true
    },
    {
      raw: "COMCAST CABLE WEB BILL",
      baseAmount: 69.99,
      newAmount: 89.99, // Contract promo expired price hike!
      category: "utilities",
      cadence: "monthly",
      day: 20
    }
  ];

  // Also generate standard non-recurring noise transactions (groceries, coffee, etc.)
  const nonRecurringTemplates = [
    { raw: "SAFEWAY STORES #284", amount: 48.20, category: "Groceries" },
    { raw: "STARBUCKS COFFEE CA", amount: 6.75, category: "Food & Drink" },
    { raw: "UBER RIDE TRIP HELPM", amount: 18.40, category: "Travel" },
    { raw: "CHEVRON GAS STATION", amount: 45.00, category: "Automotive" },
    { raw: "SWEETGREEN SF", amount: 15.60, category: "Food & Drink" },
    { raw: "BLUE BOTTLE COFFEE", amount: 5.25, category: "Food & Drink" }
  ];

  // Ingest over 6 months
  for (let m = 5; m >= 0; m--) {
    const targetMonthDate = new Date(now.getFullYear(), now.getMonth() - m, 1);
    
    // Add recurring templates
    recurringTemplates.forEach((tpl) => {
      // Determine the charge date for this month
      const chargeDate = new Date(targetMonthDate.getFullYear(), targetMonthDate.getMonth(), tpl.day);
      if (chargeDate > now) return; // Don't add future transactions

      // Determine amount: last month gets the "newAmount" (representing current price hike), earlier months get "baseAmount"
      let chargeAmount = tpl.baseAmount;
      if (tpl.fluctuating) {
        chargeAmount = tpl.baseAmount + (Math.sin(targetMonthDate.getMonth()) * 15); // Fluctuations
      } else if (m <= 1) { // Price hike active in last 2 months
        chargeAmount = tpl.newAmount;
      }

      transactions.push({
        id: `tx-${institution.toLowerCase().replace(/\s+/g, "-")}-${tpl.category}-${m}`,
        linked_account_id: `acc-${institution.toLowerCase().replace(/\s+/g, "-")}`,
        plaid_transaction_id: `plaid-tx-${institution.toLowerCase().replace(/\s+/g, "-")}-${tpl.category}-${m}`,
        merchant_raw: tpl.raw,
        amount: parseFloat(chargeAmount.toFixed(2)),
        date: chargeDate.toISOString().split("T")[0],
        category: tpl.category
      });
    });

    // Add 4-6 random noise non-recurring charges per month to make history look realistic
    const noiseCount = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < noiseCount; i++) {
      const tpl = nonRecurringTemplates[Math.floor(Math.random() * nonRecurringTemplates.length)];
      const randomDay = 1 + Math.floor(Math.random() * 27);
      const noiseDate = new Date(targetMonthDate.getFullYear(), targetMonthDate.getMonth(), randomDay);
      if (noiseDate > now) continue;

      // Add slight randomness to amount
      const noiseAmount = parseFloat((tpl.amount + (Math.random() * 5 - 2.5)).toFixed(2));

      transactions.push({
        id: `tx-noise-${institution.toLowerCase().replace(/\s+/g, "-")}-${m}-${i}`,
        linked_account_id: `acc-${institution.toLowerCase().replace(/\s+/g, "-")}`,
        plaid_transaction_id: `plaid-tx-noise-${institution.toLowerCase().replace(/\s+/g, "-")}-${m}-${i}`,
        merchant_raw: tpl.raw,
        amount: noiseAmount > 0 ? noiseAmount : tpl.amount,
        date: noiseDate.toISOString().split("T")[0],
        category: tpl.category
      });
    }
  }

  // Sort by date descending
  return transactions.sort((a, b) => b.date.localeCompare(a.date));
}

// Subscription Detection Algorithm Engine
function detectSubscriptions(userId: string, transactions: any[]): { subscriptions: any[]; alerts: any[] } {
  const now = new Date();
  
  // Group transactions by normalized merchant name
  const groups: Record<string, any[]> = {};
  transactions.forEach((tx) => {
    const norm = normalizeMerchantName(tx.merchant_raw);
    if (!groups[norm]) {
      groups[norm] = [];
    }
    groups[norm].push(tx);
  });

  const detected: any[] = [];
  const alerts: any[] = [];

  Object.entries(groups).forEach(([merchant, txs]) => {
    // Sort transactions for this merchant by date ascending
    txs.sort((a, b) => a.date.localeCompare(b.date));

    // A subscription needs at least 2 charges across historical periods
    if (txs.length < 2) return;

    // Filter out obvious one-time or highly irregular purchases (e.g., airline tickets, gas, groceries)
    const normalizedLower = merchant.toLowerCase();
    const isExcludedKeyword = 
      normalizedLower.includes("safeway") ||
      normalizedLower.includes("grocery") ||
      normalizedLower.includes("groceries") ||
      normalizedLower.includes("supermarket") ||
      normalizedLower.includes("chevron") ||
      normalizedLower.includes("shell") ||
      normalizedLower.includes("gas station") ||
      normalizedLower.includes("airline") ||
      normalizedLower.includes("airways") ||
      normalizedLower.includes("flight") ||
      normalizedLower.includes("ticket") ||
      normalizedLower.includes("hotel") ||
      normalizedLower.includes("motel") ||
      normalizedLower.includes("uber") ||
      normalizedLower.includes("lyft") ||
      normalizedLower.includes("coffee") ||
      normalizedLower.includes("starbucks") ||
      normalizedLower.includes("sweetgreen") ||
      normalizedLower.includes("blue bottle") ||
      normalizedLower.includes("cafe") ||
      normalizedLower.includes("restaurant") ||
      normalizedLower.includes("food & drink") ||
      normalizedLower.includes("travel") ||
      normalizedLower.includes("automotive");

    if (isExcludedKeyword) return;

    // Strict validation: Find at least one pair of transactions (i, j) with i < j
    // that has a consistent cadence (weekly: 5-10 days, monthly: 20-40 days, annual: 330-395 days)
    // AND similar amounts (difference within 40% of max amount, or within $30 absolute difference)
    let matchedCadence: 'weekly' | 'monthly' | 'annual' | null = null;
    let hasConsistentPattern = false;

    for (let i = 0; i < txs.length; i++) {
      for (let j = i + 1; j < txs.length; j++) {
        const d1 = new Date(txs[i].date);
        const d2 = new Date(txs[j].date);
        const diffMs = d2.getTime() - d1.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        let pairCadence: 'weekly' | 'monthly' | 'annual' | null = null;
        if (diffDays >= 5 && diffDays <= 10) {
          pairCadence = 'weekly';
        } else if (diffDays >= 20 && diffDays <= 40) {
          pairCadence = 'monthly';
        } else if (diffDays >= 330 && diffDays <= 395) {
          pairCadence = 'annual';
        }

        if (pairCadence) {
          const a = txs[i].amount;
          const b = txs[j].amount;
          const maxAmt = Math.max(a, b);
          const amtDiff = Math.abs(a - b);

          const isSimilarAmount = maxAmt === 0 ? true : (amtDiff / maxAmt <= 0.40) || (amtDiff <= 30);

          if (isSimilarAmount) {
            hasConsistentPattern = true;
            matchedCadence = pairCadence;
            break;
          }
        }
      }
      if (hasConsistentPattern) break;
    }

    if (!hasConsistentPattern || !matchedCadence) return;

    const firstTx = txs[0];
    const lastTx = txs[txs.length - 1];

    // Determine current price and price history
    const latestAmount = lastTx.amount;
    const priceHistory = txs.map((tx) => ({
      date: tx.date,
      amount: tx.amount
    }));

    // Calculate next expected charge date
    const lastChargeDateObj = new Date(lastTx.date);
    let nextExpectedDate = new Date(lastChargeDateObj);
    if (matchedCadence === 'monthly') {
      nextExpectedDate.setMonth(nextExpectedDate.getMonth() + 1);
    } else if (matchedCadence === 'weekly') {
      nextExpectedDate.setDate(nextExpectedDate.getDate() + 7);
    } else if (matchedCadence === 'annual') {
      nextExpectedDate.setFullYear(nextExpectedDate.getFullYear() + 1);
    }
    
    const category = getMerchantCategory(merchant);

    // Create unique ID for subscription
    const subId = `sub-${userId}-${merchant.toLowerCase().replace(/\s+/g, "-")}`;

    // Detect Price Changes!
    const uniqueAmounts = Array.from(new Set(txs.map((t) => t.amount)));
    let priceHiked = false;
    let priceDecreased = false;
    let oldAmount = latestAmount;

    if (uniqueAmounts.length > 1) {
      const previousCharges = txs.slice(0, txs.length - 1);
      const prevAvg = previousCharges.reduce((s, x) => s + x.amount, 0) / previousCharges.length;
      
      if (latestAmount > prevAvg + 0.50) {
        priceHiked = true;
        oldAmount = previousCharges[previousCharges.length - 1].amount;
      } else if (latestAmount < prevAvg - 0.50) {
        priceDecreased = true;
        oldAmount = previousCharges[previousCharges.length - 1].amount;
      }
    }

    const sub = {
      id: subId,
      user_id: userId,
      merchant_normalized: merchant,
      category,
      amount: latestAmount,
      cadence: matchedCadence,
      next_expected_date: nextExpectedDate.toISOString().split("T")[0],
      first_seen_date: firstTx.date,
      last_charged_date: lastTx.date,
      price_history: priceHistory,
      user_status: 'active'
    };

    detected.push(sub);

    // Trigger Price Change Alert if detected
    if (priceHiked) {
      alerts.push({
        id: `alert-${subId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        user_id: userId,
        type: 'price_increase',
        title: `Price Hike Detected!`,
        message: `Your ${merchant} bill increased from $${oldAmount.toFixed(2)} to $${latestAmount.toFixed(2)}.`,
        date: new Date().toISOString(),
        read: false,
        meta: {
          subscription_id: subId,
          merchant,
          old_amount: oldAmount,
          new_amount: latestAmount
        }
      });
    } else if (priceDecreased) {
      alerts.push({
        id: `alert-${subId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        user_id: userId,
        type: 'price_decrease',
        title: `Price Decrease Detected!`,
        message: `Your ${merchant} bill decreased from $${oldAmount.toFixed(2)} to $${latestAmount.toFixed(2)}.`,
        date: new Date().toISOString(),
        read: false,
        meta: {
          subscription_id: subId,
          merchant,
          old_amount: oldAmount,
          new_amount: latestAmount
        }
      });
    }
  });

  return { subscriptions: detected, alerts };
}

// Helper to run detection and merge/preserve existing user_status values for detected subscriptions
function detectAndMergeSubscriptions(userId: string, db: DbSchema): { subscriptions: any[]; alerts: any[] } {
  const transactions = db.transactions[userId] || [];
  const { subscriptions, alerts } = detectSubscriptions(userId, transactions);
  
  const existingSubs = db.subscriptions[userId] || [];
  const existingStatusMap = new Map<string, string>();
  existingSubs.forEach((sub) => {
    if (sub.id && sub.user_status) {
      existingStatusMap.set(sub.id, sub.user_status);
    }
  });

  subscriptions.forEach((sub) => {
    if (existingStatusMap.has(sub.id)) {
      sub.user_status = existingStatusMap.get(sub.id);
    }
  });

  return { subscriptions, alerts };
}

// Helper to merge newly detected alerts without duplicating existing ones
function mergeNewAlerts(existingAlerts: any[], newAlerts: any[]): any[] {
  const merged = [...existingAlerts];
  for (const alert of newAlerts) {
    const isDuplicate = existingAlerts.some(existing => 
      existing.user_id === alert.user_id &&
      existing.type === alert.type &&
      existing.meta?.subscription_id === alert.meta?.subscription_id &&
      existing.meta?.new_amount === alert.meta?.new_amount
    );
    if (!isDuplicate) {
      merged.push(alert);
    }
  }
  return merged;
}


// --- API ROUTES ---

// 1. Auth Mock API
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const db = loadDb();
  
  // Find user by email or fallback to demo account
  let user = Object.values(db.users).find((u) => u.email.toLowerCase() === email.toLowerCase());
  
  if (!user) {
    // Auto register for demo simplicity
    const newId = `user-${Date.now()}`;
    user = {
      id: newId,
      email,
      auth_provider: "email",
      created_at: new Date().toISOString(),
      subscription_tier: "free"
    };
    db.users[newId] = user;
    saveDb(db);
  }
  
  // Set session cookie
  res.setHeader("Set-Cookie", `session_userId=${user.id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
  res.json({ success: true, user });
});

app.post("/api/auth/logout", (req, res) => {
  res.setHeader("Set-Cookie", "session_userId=; Path=/; HttpOnly; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  res.json({ success: true });
});

app.get("/api/auth/current", (req, res) => {
  const db = loadDb();
  
  const userIdHeader = req.headers["x-user-id"] as string;
  const userIdQuery = req.query.userId as string;
  
  // Parse manual cookie
  let userIdCookie = "";
  const cookieHeader = req.headers.cookie || "";
  cookieHeader.split(";").forEach((cookie) => {
    const parts = cookie.split("=");
    if (parts.length === 2 && parts[0].trim() === "session_userId") {
      userIdCookie = parts[1].trim();
    }
  });

  const userId = userIdQuery || userIdHeader || userIdCookie;

  if (userId && db.users[userId]) {
    res.json({ user: db.users[userId] });
  } else {
    res.json({ user: null });
  }
});

app.post("/api/auth/update-tier", (req, res) => {
  const { userId, tier } = req.body;
  const db = loadDb();
  if (db.users[userId]) {
    db.users[userId].subscription_tier = tier;
    saveDb(db);
    res.json({ success: true, user: db.users[userId] });
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

// 2. Plaid Simulated Link API
app.post("/api/plaid/link", (req, res) => {
  const { userId, institutionName, username } = req.body;
  if (!userId) return res.status(400).json({ error: "userId is required" });

  const db = loadDb();
  
  const usernameParam = username || "user_good";
  let accountHolderName = "Avinash";
  if (usernameParam.toLowerCase() !== "user_good" && usernameParam.toLowerCase() !== "user_good_hikes") {
    accountHolderName = usernameParam
      .trim()
      .split(/[-_]+/)
      .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  const accountId = `acc-${institutionName.toLowerCase().replace(/\s+/g, "-")}`;
  const linkedAccount = {
    id: accountId,
    user_id: userId,
    plaid_item_id: `item-${Date.now()}`,
    institution_name: institutionName,
    status: 'active',
    account_type: 'checking',
    last_four: Math.floor(1000 + Math.random() * 9000).toString(),
    account_holder_name: accountHolderName
  };

  // 1. Save linked account
  if (!db.linkedAccounts[userId]) {
    db.linkedAccounts[userId] = [];
  }
  // Check if already linked
  if (db.linkedAccounts[userId].some((acc) => acc.id === accountId)) {
    return res.json({ success: true, message: "Account already linked." });
  }
  
  db.linkedAccounts[userId].push(linkedAccount);

  // Update the user profile name based on the first/primary linked account's holder name
  const userAccounts = db.linkedAccounts[userId] || [];
  if (userAccounts.length > 0) {
    const primaryAccount = userAccounts.find(acc => acc.account_holder_name);
    if (primaryAccount && db.users[userId]) {
      db.users[userId].name = primaryAccount.account_holder_name;
    }
  }

  // 2. Ingest transactions for account
  const newTxs = generateMockTransactions(institutionName).map((tx) => ({
    ...tx,
    linked_account_id: accountId
  }));
  if (!db.transactions[userId]) {
    db.transactions[userId] = [];
  }
  db.transactions[userId] = [...db.transactions[userId], ...newTxs];

  // 3. Run recurring subscription detection
  const { subscriptions, alerts } = detectAndMergeSubscriptions(userId, db);
  db.subscriptions[userId] = subscriptions;
  db.alerts = mergeNewAlerts(db.alerts, alerts);

  saveDb(db);
  res.json({ success: true, linkedAccount, subscriptionsCount: subscriptions.length, user: db.users[userId] });
});

// Real Plaid endpoints
app.get("/api/plaid/config", (req, res) => {
  res.json({
    configured: isPlaidConfigured(),
    clientId: process.env.PLAID_CLIENT_ID ? "configured" : "missing",
    secret: process.env.PLAID_SECRET ? "configured" : "missing",
  });
});

app.post("/api/plaid/create-link-token", async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ error: "userId is required" });

  try {
    const client = getPlaidClient();
    const linkTokenParams = {
      user: { client_user_id: userId },
      client_name: 'Bill Auditor',
      products: ['transactions'] as any,
      country_codes: ['US'] as any,
      language: 'en',
    };
    const response = await client.linkTokenCreate(linkTokenParams);
    res.json({ success: true, link_token: response.data.link_token });
  } catch (err: any) {
    console.error("Error creating Plaid Link token:", err?.response?.data || err);
    res.status(500).json({ 
      error: "Failed to create Plaid Link token", 
      details: err?.response?.data || err.message 
    });
  }
});

app.post("/api/plaid/exchange-public-token", async (req, res) => {
  const { userId, public_token, institutionName } = req.body;
  if (!userId || !public_token) {
    return res.status(400).json({ error: "userId and public_token are required" });
  }

  try {
    const client = getPlaidClient();
    
    // 1. Exchange public token for access token
    const exchangeResponse = await client.itemPublicTokenExchange({
      public_token,
    });
    const accessToken = exchangeResponse.data.access_token;
    const itemId = exchangeResponse.data.item_id;

    // 2. Fetch account details to get last_four and account_type
    const accountsResponse = await client.accountsGet({
      access_token: accessToken,
    });
    const plaidAccount = accountsResponse.data.accounts[0]; // grab first account
    
    // 2b. Fetch account holder name using Plaid's Identity product
    let accountHolderName = "Avinash"; // Default sandbox fallback
    try {
      console.log("Fetching Plaid Identity details...");
      const identityResponse = await client.identityGet({
        access_token: accessToken,
      });
      const accounts = identityResponse.data.accounts || [];
      for (const account of accounts) {
        if (account.owners && account.owners.length > 0) {
          const owner = account.owners[0];
          if (owner.names && owner.names.length > 0) {
            accountHolderName = owner.names[0];
            if (accountHolderName) {
              break;
            }
          }
        }
      }
    } catch (identityErr: any) {
      console.warn("Could not fetch Plaid Identity product data, using sandbox/default fallback:", identityErr?.response?.data || identityErr.message);
      // Fallback name for Sandbox environments if identity product is not enabled/configured
      accountHolderName = "Avinash";
    }

    const accountId = `acc-plaid-${plaidAccount?.account_id || Date.now()}`;
    const linkedAccount = {
      id: accountId,
      user_id: userId,
      plaid_item_id: itemId,
      institution_name: institutionName || 'Plaid Connected Bank',
      status: 'active',
      account_type: plaidAccount?.subtype || plaidAccount?.type || 'checking',
      last_four: plaidAccount?.mask || '0000',
      account_holder_name: accountHolderName
    };

    const db = loadDb();

    // 3. Save linked account
    if (!db.linkedAccounts[userId]) {
      db.linkedAccounts[userId] = [];
    }
    // Remove existing if matching ID to prevent duplicate
    db.linkedAccounts[userId] = db.linkedAccounts[userId].filter((acc) => acc.id !== accountId);
    db.linkedAccounts[userId].push(linkedAccount);

    // Update the user profile name based on the first/primary linked account's holder name
    const userAccounts = db.linkedAccounts[userId] || [];
    if (userAccounts.length > 0) {
      const primaryAccount = userAccounts.find(acc => acc.account_holder_name);
      if (primaryAccount && db.users[userId]) {
        db.users[userId].name = primaryAccount.account_holder_name;
      }
    }

    // 4. Fetch transactions from Plaid (up to 6 months)
    const endDate = new Date().toISOString().split('T')[0];
    const start = new Date();
    start.setMonth(start.getMonth() - 6);
    const startDate = start.toISOString().split('T')[0];

    console.log(`Fetching Plaid transactions for ${institutionName} from ${startDate} to ${endDate}`);
    
    const transactionsResponse = await client.transactionsGet({
      access_token: accessToken,
      start_date: startDate,
      end_date: endDate,
      options: {
        count: 250,
      }
    });

    const plaidTransactions = transactionsResponse.data.transactions || [];
    console.log(`Fetched ${plaidTransactions.length} transactions from Plaid`);

    // 5. Map Plaid transactions into our db transaction schema
    const mappedTxs = plaidTransactions.map((tx) => {
      const normalizedMerchant = normalizeMerchantName(tx.name || tx.merchant_name || "");
      const category = getMerchantCategory(normalizedMerchant);

      return {
        id: `tx-plaid-${tx.transaction_id}`,
        linked_account_id: accountId,
        plaid_transaction_id: tx.transaction_id,
        merchant_raw: tx.name,
        amount: Math.abs(tx.amount), // Outflows are positive in Plaid, but use Math.abs to be perfectly safe
        date: tx.date,
        category: category
      };
    });

    // If the bank is Tartan Bank, Plaid Connected Bank, or any Sandbox bank,
    // inject some realistic recurring transaction history so our detection engine actually finds subscriptions!
    const isPlaidSandbox = institutionName === "Tartan Bank" || institutionName === "Plaid Connected Bank" || (institutionName && institutionName.toLowerCase().includes("tartan")) || (institutionName && institutionName.toLowerCase().includes("sandbox"));
    
    if (isPlaidSandbox) {
      console.log(`Injecting mock recurring transactions for sandbox bank: ${institutionName}`);
      const mockTxs = generateMockTransactions(institutionName || "Tartan Bank");
      const mappedMockTxs = mockTxs.map((tx) => ({
        ...tx,
        id: `tx-plaid-mock-${tx.id}`,
        linked_account_id: accountId
      }));
      mappedTxs.push(...mappedMockTxs);
    }

    // 6. Save transactions to our db
    if (!db.transactions[userId]) {
      db.transactions[userId] = [];
    }
    // Filter out old transactions for this account if any to prevent duplicates
    db.transactions[userId] = db.transactions[userId].filter((tx) => tx.linked_account_id !== accountId);
    db.transactions[userId] = [...db.transactions[userId], ...mappedTxs];

    // 7. Run recurring subscription detection
    const { subscriptions, alerts } = detectAndMergeSubscriptions(userId, db);
    db.subscriptions[userId] = subscriptions;
    db.alerts = mergeNewAlerts(db.alerts, alerts);

    saveDb(db);

    res.json({ 
      success: true, 
      linkedAccount, 
      subscriptionsCount: subscriptions.length,
      transactionsCount: mappedTxs.length
    });

  } catch (err: any) {
    console.error("Error exchanging Plaid token or fetching transactions:", err?.response?.data || err);
    res.status(500).json({ 
      error: "Failed to link Plaid account and fetch transactions", 
      details: err?.response?.data || err.message 
    });
  }
});

// Get user accounts
app.get("/api/plaid/accounts", (req, res) => {
  const userId = req.query.userId as string || "demo-user";
  const db = loadDb();
  const accounts = db.linkedAccounts[userId] || [];
  res.json({ accounts });
});

// Remove linked account
app.post("/api/plaid/disconnect", (req, res) => {
  const { userId, accountId } = req.body;
  const db = loadDb();
  
  if (db.linkedAccounts[userId]) {
    db.linkedAccounts[userId] = db.linkedAccounts[userId].filter((acc) => acc.id !== accountId);
  }
  if (db.transactions[userId]) {
    db.transactions[userId] = db.transactions[userId].filter((tx) => tx.linked_account_id !== accountId);
  }
  
  // Re-detect
  const { subscriptions } = detectAndMergeSubscriptions(userId, db);
  
  // Preserve manually added custom subscriptions (with is_custom: true)
  const manualSubs = (db.subscriptions[userId] || []).filter((sub) => sub.is_custom);
  
  // Combine detected subscriptions and manual ones
  const combined = [...subscriptions];
  manualSubs.forEach((mSub) => {
    if (!combined.some((c) => c.id === mSub.id || c.merchant_normalized === mSub.merchant_normalized)) {
      combined.push(mSub);
    }
  });

  db.subscriptions[userId] = combined;

  // Filter out any alerts that belong to this user and refer to subscriptions that no longer exist
  const remainingSubIds = new Set(combined.map((sub) => sub.id));
  if (db.alerts) {
    db.alerts = db.alerts.filter((alert) => {
      if (alert.user_id !== userId) return true;
      if (alert.meta && alert.meta.subscription_id) {
        return remainingSubIds.has(alert.meta.subscription_id);
      }
      return true;
    });
  }
  
  saveDb(db);
  res.json({ success: true });
});

// 3. Transactions CRUD (Allows adding custom transactions to test detection!)
app.get("/api/transactions", (req, res) => {
  const userId = req.query.userId as string || "demo-user";
  const db = loadDb();
  const transactions = db.transactions[userId] || [];
  res.json({ transactions });
});

app.post("/api/transactions/custom", (req, res) => {
  const { userId, merchant_raw, amount, date, category } = req.body;
  const db = loadDb();

  const tx = {
    id: `tx-custom-${Date.now()}`,
    linked_account_id: "acc-custom-uploads",
    plaid_transaction_id: `plaid-custom-${Date.now()}`,
    merchant_raw,
    amount: parseFloat(amount),
    date,
    category: category || "other"
  };

  if (!db.transactions[userId]) {
    db.transactions[userId] = [];
  }
  db.transactions[userId].push(tx);

  // Trigger subscription detection on the updated transaction stack
  const { subscriptions, alerts } = detectAndMergeSubscriptions(userId, db);
  db.subscriptions[userId] = subscriptions;
  db.alerts = mergeNewAlerts(db.alerts, alerts);

  saveDb(db);
  res.json({ success: true, transaction: tx, detectedCount: subscriptions.length });
});

// 4. Subscriptions API
app.get("/api/subscriptions", (req, res) => {
  const userId = req.query.userId as string || "demo-user";
  const db = loadDb();
  
  // Re-run subscription detection dynamically so the user gets up-to-date accurate results
  const { subscriptions } = detectAndMergeSubscriptions(userId, db);
  
  // Preserve manually added custom subscriptions (with is_custom: true)
  const manualSubs = (db.subscriptions[userId] || []).filter((sub) => sub.is_custom);
  
  // Combine detected subscriptions and manual ones
  const combined = [...subscriptions];
  manualSubs.forEach((mSub) => {
    if (!combined.some((c) => c.id === mSub.id || c.merchant_normalized === mSub.merchant_normalized)) {
      combined.push(mSub);
    }
  });

  db.subscriptions[userId] = combined;
  saveDb(db);
  
  res.json({ subscriptions: combined });
});

app.post("/api/subscriptions/update-status", (req, res) => {
  const { userId, subscriptionId, status } = req.body;
  const db = loadDb();
  
  if (db.subscriptions[userId]) {
    const subIndex = db.subscriptions[userId].findIndex((sub) => sub.id === subscriptionId);
    if (subIndex !== -1) {
      db.subscriptions[userId][subIndex].user_status = status;
      saveDb(db);
      return res.json({ success: true, subscription: db.subscriptions[userId][subIndex] });
    }
  }
  res.status(404).json({ error: "Subscription not found" });
});

// Add a manual custom subscription
app.post("/api/subscriptions/manual", (req, res) => {
  const { userId, merchant, amount, category, cadence, nextDate } = req.body;
  const db = loadDb();

  const sub = {
    id: `sub-${userId}-manual-${Date.now()}`,
    user_id: userId,
    merchant_normalized: merchant,
    category,
    amount: parseFloat(amount),
    cadence,
    next_expected_date: nextDate,
    first_seen_date: new Date().toISOString().split("T")[0],
    last_charged_date: new Date().toISOString().split("T")[0],
    price_history: [{ date: new Date().toISOString().split("T")[0], amount: parseFloat(amount) }],
    user_status: 'active',
    is_custom: true
  };

  if (!db.subscriptions[userId]) {
    db.subscriptions[userId] = [];
  }
  db.subscriptions[userId].push(sub);
  saveDb(db);
  res.json({ success: true, subscription: sub });
});

// 5. Cancellation Guide API
app.get("/api/subscriptions/:id/cancel-guide", (req, res) => {
  const subId = req.params.id;
  const merchantName = req.query.merchant as string;
  
  const db = loadDb();
  let subscriptionCategory = 'other';
  // Find subscription category by ID across all users
  for (const uId of Object.keys(db.subscriptions)) {
    const foundSub = db.subscriptions[uId].find(s => s.id === subId);
    if (foundSub) {
      subscriptionCategory = foundSub.category;
      break;
    }
  }

  // Check if it is a utility based on category or merchant name keywords
  const isUtility = subscriptionCategory === 'utilities' || 
    ["pge", "comcast", "xfinity", "utility", "electric", "power", "water", "gas", "internet", "cable", "trash"].some(keyword => merchantName.toLowerCase().includes(keyword));
  
  // Check if it is a physical/transactional merchant (food, dining, retail, travel) where a digital subscription is not applicable
  const isTransactional = ["mcdonald", "starbucks", "kfc", "sweetgreen", "blue bottle", "cafe", "restaurant", "food", "dining", "coffee", "target", "costco", "walmart", "grocery", "safeway", "supermarket", "retail", "shop", "boutique", "market", "uber", "lyft", "airline", "airways", "flight", "hotel", "motel", "travel", "transit", "taxi"].some(keyword => merchantName.toLowerCase().includes(keyword));

  // Find guide locally with flexible matching
  let guide = CANCELLATION_GUIDES[merchantName];
  
  if (!guide) {
    const keys = Object.keys(CANCELLATION_GUIDES);
    const matchedKey = keys.find(k => 
      k.toLowerCase() === merchantName.toLowerCase() || 
      merchantName.toLowerCase().includes(k.toLowerCase()) ||
      k.toLowerCase().includes(merchantName.toLowerCase())
    );
    if (matchedKey) {
      guide = CANCELLATION_GUIDES[matchedKey];
    }
  }

  if (isUtility) {
    const utilityGuide = {
      method: guide?.method || "phone",
      instructions: "This is a utility tied to your service address — you can't cancel it, but you can dispute or negotiate the price. Consider using our Bill Negotiation feature instead.",
      phone_number: guide?.phone_number || "800-743-5000",
      url: guide?.url || `https://www.google.com/search?q=how+to+negotiate+bill+${encodeURIComponent(merchantName)}`,
      difficulty: guide?.difficulty || "Requires a call",
      is_verified: guide ? true : false,
      script_tip: "You cannot cancel utility services, but you can request CARE or FERA program rate discounts, ask for an introductory promotional extension, or request a Home Energy/Water Audit to help lower usage-based costs."
    };
    res.json({ guide: utilityGuide });
  } else if (isTransactional) {
    const transactionalGuide = {
      method: "none",
      instructions: `This is a physical transaction or dining/retail expense at ${merchantName}, not a cancellable digital subscription.`,
      url: `https://www.google.com/search?q=${encodeURIComponent(merchantName)}`,
      difficulty: "N/A - Non-Subscription",
      is_verified: false,
      script_tip: `Since ${merchantName} is a physical storefront or transactional vendor rather than a digital subscription, there are no retention discount plans or cancellation procedures. Focus on managing your personal spending habits or frequency of purchases to reduce costs.`
    };
    res.json({ guide: transactionalGuide });
  } else {
    if (guide) {
      res.json({ guide: { ...guide, is_verified: true } });
    } else {
      // Generic fallback guide
      const fallbackGuide = {
        method: "chat",
        instructions: `To cancel ${merchantName}, log into your online dashboard settings or profile panel. Locate the "Billing", "Plan", or "Subscription" tab and select "Cancel". Alternatively, reach out to their customer support chat.`,
        url: `https://www.google.com/search?q=how+to+cancel+${encodeURIComponent(merchantName)}`,
        script_tip: `When canceling ${merchantName}, clearly state you are transitioning to a free alternative due to budget constraints. Many services may offer a promotional discount or temporary rate reduction during the checkout flow to prevent cancellation.`,
        is_verified: false,
        difficulty: "Requires an account visit"
      };
      res.json({ guide: fallbackGuide });
    }
  }
});

// 6. Alerts API
app.get("/api/alerts", (req, res) => {
  const userId = req.query.userId as string || "demo-user";
  const db = loadDb();
  const userAlerts = db.alerts.filter((a) => a.user_id === userId);
  res.json({ alerts: userAlerts });
});

app.post("/api/alerts/read", (req, res) => {
  const { alertId } = req.body;
  const db = loadDb();
  const alertIndex = db.alerts.findIndex((a) => a.id === alertId);
  if (alertIndex !== -1) {
    db.alerts[alertIndex].read = true;
    saveDb(db);
    return res.json({ success: true });
  }
  res.status(404).json({ error: "Alert not found" });
});

app.post("/api/alerts/clear", (req, res) => {
  const { userId } = req.body;
  const db = loadDb();
  db.alerts = db.alerts.filter((a) => a.user_id !== userId);
  saveDb(db);
  res.json({ success: true });
});

// 7. Gemini API: Smart script drafting & negotiation assistance
app.post("/api/gemini/cancel-script", async (req, res) => {
  const { merchant, reason, billingAmount, userEmail, category } = req.body;
  
  const isUtility = category === 'utilities' || 
    ["pge", "comcast", "xfinity", "utility", "electric", "power", "water", "gas", "internet", "cable", "trash"].some(keyword => merchant.toLowerCase().includes(keyword));

  const isTransactional = ["mcdonald", "starbucks", "kfc", "sweetgreen", "blue bottle", "cafe", "restaurant", "food", "dining", "coffee", "target", "costco", "walmart", "grocery", "safeway", "supermarket", "retail", "shop", "boutique", "market", "uber", "lyft", "airline", "airways", "flight", "hotel", "motel", "travel", "transit", "taxi"].some(keyword => merchant.toLowerCase().includes(keyword));

  if (!ai) {
    if (isUtility) {
      const fallbackScript = `Subject: Inquiry Regarding Price Increase & Rate Relief Options - Account under ${userEmail}

Dear ${merchant} Customer Support,

I am writing to inquire about the recent charges and the rate increases on my utility service account. As this service is connected directly to my residence, continuing to receive reliable service is essential, but the current billing amount of $${billingAmount}/month is creating a significant strain on my household budget.

I would like to request a formal review of my account to determine if I qualify for any:
1. Rate assistance or relief programs (such as income-qualified CARE, FERA, or medical baseline options).
2. Energy audit or conservation incentives that can lower my usage-based costs.
3. Special promotional pricing or municipal discount plans that might be applicable to my address.

Please let me know how we can adjust my plan or establish a rate that is more manageable.

Thank you for your assistance.

Sincerely,
[Your Name]`;

      return res.json({ 
        script: fallbackScript, 
        isAI: false,
        tips: [
          "This is a utility tied to your service address — you cannot cancel it, but you can dispute or negotiate the rate.",
          "Call and request to speak to a Billing Supervisor or Rate Specialist. Specifically ask: 'Are there any rate assistance programs, such as CARE or FERA, that I might qualify for?'",
          "Ask for a free Home Energy Audit to discover where you can reduce consumption to lower the bill naturally."
        ]
      });
    }

    if (isTransactional) {
      const fallbackScript = `Subject: Budget Optimization Advice for ${merchant}

To optimize your expenses at ${merchant}, consider the following budgeting template:

1. Frequency Tracking: Log your visits or purchases at ${merchant} over the last 30 days.
2. Savings Target: Try to reduce your spending at ${merchant} by 20% next month by preparing alternatives at home or scheduling purchases in advance.
3. Loyalty Program: Check if ${merchant} offers a free customer rewards or loyalty app where you can earn cashback, points, or order discounts on your necessary purchases.

Since this is a physical merchant/store rather than a recurring digital subscription, there is no formal cancellation process or subscription contract.`;

      return res.json({ 
        script: fallbackScript, 
        isAI: false,
        tips: [
          "This is a transactional physical merchant, not a recurring digital subscription. You cannot cancel it via an online subscription portal.",
          "Check if they have a mobile app or loyalty rewards program to earn points or discounts on necessary visits.",
          "Focus on budget tracking and setting a monthly spending limit for discretionary dining or shopping."
        ]
      });
    }

    // If API key is missing or model fails, return a high-quality preset template
    const fallbackScript = `Subject: Request to Cancel My Subscription - ${merchant}

Dear ${merchant} Billing Support,

I am writing to formally request the immediate cancellation of my subscription for ${merchant}, currently billed at $${billingAmount}/month under the email address (${userEmail}). 

Due to recent changes in my personal budget and overlapping software costs (specifically tracking my rising AI tool stack), I am trimming down my monthly expenses.

Please confirm that:
1. My subscription has been cancelled and no further recurring charges will be processed.
2. I will retain access to the services through the end of my current paid billing cycle.

Thank you for your assistance.

Sincerely,
[Your Name]`;

    return res.json({ 
      script: fallbackScript, 
      isAI: false,
      tips: [
        "Mention that you are switching to a free alternative because of budget rules.",
        "Be polite but firm: customer agents are trained to offer high retention discounts. Ask: 'Do you have any ongoing promotion or loyalty discount that could lower my rate?'",
        "If they refuse, complete the cancellation and look for the confirmation email immediately."
      ]
    });
  }

  try {
    let prompt = "";
    if (isUtility) {
      prompt = `You are a professional consumer finance advocate and utility auditor.
Write a highly persuasive, polite but firm dispute/negotiation letter (not a cancellation request) that the user can copy-paste to negotiate a lower bill or dispute recent price hikes for the following utility service:
- Utility Provider: ${merchant}
- Current Monthly Cost: $${billingAmount}
- User Email: ${userEmail}
- Reason/Context: ${reason}

Include:
1. An Email/Chat Dispute & Rate Negotiation Letter (direct, professional, structured. Focus on rate relief, discounts like CARE/FERA, and budget billing).
2. 3 tactical insider negotiation tips specific to ${merchant} or its utility category (e.g., asking for CARE/FERA, energy-saving plans, budget billing options, or rate relief) to help lower their monthly cost. Do not include subscription-style retention/cancel discount tips.

Format the output as a JSON object with keys "script" (string with email contents) and "tips" (array of 3 strings). Ensure the JSON is clean and valid. Do not wrap in markdown block, just return valid JSON.`;
    } else if (isTransactional) {
      prompt = `You are a professional consumer finance advocate and budgeting consultant.
The user has requested advice on managing their recurring transactional expense at ${merchant} (which is a physical storefront, restaurant, retail store, or travel vendor, NOT a recurring digital subscription).
Write a high-quality budgeting optimization plan and advice page for this merchant:
- Merchant: ${merchant}
- Monthly Spending: $${billingAmount}
- User Email: ${userEmail}
- Goal/Reason: ${reason}

Include:
1. A polite, encouraging, structured budget reduction plan outlining how they can curb discretionary spending at ${merchant} or use rewards to save money. Explain clearly that this is a physical store/restaurant rather than a digital subscription with a formal cancellation flow.
2. 3 highly specific, practical, non-generic cost-saving tips for ${merchant} or its specific consumer category (e.g. food/dining rewards apps, generic/store brand switching, off-peak timing, or bulk purchase alternatives). Do NOT mention subscription cancellation or loyalty cancellation retention discounts.

Format the output as a JSON object with keys "script" (string with the structured budgeting plan) and "tips" (array of 3 strings). Ensure the JSON is clean and valid. Do not wrap in markdown block, just return valid JSON.`;
    } else {
      prompt = `You are a professional consumer finance advocate and subscription auditor. 
Write a highly persuasive, polite but firm script/email that the user can copy-paste to cancel their subscription or negotiate a lower bill for the following service:
- Merchant: ${merchant}
- Current Monthly Cost: $${billingAmount}
- User Email: ${userEmail}
- Reason for Canceling/Negotiating: ${reason}

Include:
1. An Email/Chat Cancellation Script (direct, clean, structured).
2. 3 tactical insider negotiation tips specific to ${merchant} or its category (e.g. if it is a major software/AI service, streaming service, or fitness club) to get loyalty discounts or waive termination fees. Do not claim specific hallucinated discount percentages (like 20-50% off for 3 months) as guaranteed for every merchant.

Format the output as a JSON object with keys "script" (string with email contents) and "tips" (array of 3 strings). Ensure the JSON is clean and valid. Do not wrap in markdown block, just return valid JSON.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const parsedResult = JSON.parse(response.text.trim());
    res.json({
      script: parsedResult.script,
      tips: parsedResult.tips,
      isAI: true
    });
  } catch (err) {
    console.error("Gemini script generation error:", err);
    res.status(500).json({ error: "Failed to generate cancellation script" });
  }
});

// 6. Feedback API
app.post("/api/feedback", (req, res) => {
  const { confusing, like, userEmail } = req.body;
  if (!confusing && !like) {
    return res.status(400).json({ error: "At least one feedback field is required." });
  }

  const db = loadDb();
  if (!db.feedback) {
    db.feedback = [];
  }

  const newFeedback = {
    id: `fb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    confusing: confusing || "",
    like: like || "",
    userEmail: userEmail || "Anonymous",
    timestamp: new Date().toISOString()
  };

  db.feedback.push(newFeedback);
  saveDb(db);

  res.json({ success: true, feedback: newFeedback });
});

app.get("/api/feedback", (req, res) => {
  const providedPassword = req.headers["x-admin-password"];
  const adminPassword = process.env.FEEDBACK_ADMIN_PASSWORD || "admin123";
  
  if (providedPassword !== adminPassword) {
    return res.status(401).json({ success: false, error: "Unauthorized access" });
  }

  const db = loadDb();
  res.json({ success: true, feedback: db.feedback || [] });
});

app.delete("/api/feedback/:id", (req, res) => {
  const { id } = req.params;
  const providedPassword = req.headers["x-admin-password"];
  const adminPassword = process.env.FEEDBACK_ADMIN_PASSWORD || "admin123";

  if (providedPassword !== adminPassword) {
    return res.status(401).json({ success: false, error: "Unauthorized access" });
  }

  const db = loadDb();
  if (db.feedback) {
    db.feedback = db.feedback.filter((fb) => fb.id !== id);
    saveDb(db);
  }
  res.json({ success: true });
});

// 7. Negotiation Tracking API
app.post("/api/negotiations", (req, res) => {
  const { userId, subscriptionId, merchant, didCall, outcome, originalAmount, newAmount } = req.body;
  const user_id = userId || "demo-user";

  if (!subscriptionId || !merchant || outcome === undefined) {
    return res.status(400).json({ error: "subscriptionId, merchant, and outcome are required" });
  }

  const db = loadDb();
  if (!db.negotiations) {
    db.negotiations = [];
  }

  // Calculate savings_amount
  let savings_amount = 0;
  const orig = Number(originalAmount) || 0;
  const newAmt = Number(newAmount) || 0;

  if (outcome === "Saved money") {
    savings_amount = Math.max(0, orig - newAmt);
  } else if (outcome === "Cancelled") {
    savings_amount = orig;
  }

  const logEntry = {
    id: `neg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    subscription_id: subscriptionId,
    merchant,
    did_call: !!didCall,
    outcome,
    original_amount: orig,
    new_amount: outcome === "Saved money" ? newAmt : undefined,
    savings_amount,
    timestamp: new Date().toISOString(),
    user_id
  };

  db.negotiations.push(logEntry);

  // Update subscription in DB if it exists
  if (db.subscriptions[user_id]) {
    const subIndex = db.subscriptions[user_id].findIndex((sub) => sub.id === subscriptionId);
    if (subIndex !== -1) {
      if (outcome === "Saved money") {
        db.subscriptions[user_id][subIndex].amount = newAmt;
        if (!db.subscriptions[user_id][subIndex].price_history) {
          db.subscriptions[user_id][subIndex].price_history = [];
        }
        db.subscriptions[user_id][subIndex].price_history.push({
          date: new Date().toISOString().split('T')[0],
          amount: newAmt
        });
      } else if (outcome === "Cancelled") {
        db.subscriptions[user_id][subIndex].user_status = "cancelled";
      }
    }
  }

  saveDb(db);
  res.json({ success: true, negotiation: logEntry });
});

app.get("/api/negotiations", (req, res) => {
  const userId = req.query.userId as string || "demo-user";
  const db = loadDb();
  const userNegotiations = (db.negotiations || []).filter((n: any) => n.user_id === userId);
  res.json({ success: true, negotiations: userNegotiations });
});


// Set up Vite dev-server middleware or serve static files in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (!process.env.VERCEL) {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

startServer();

export default app;
