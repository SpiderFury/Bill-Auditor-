import { LinkedAccount } from '../types';

// --- IN-MEMORY/LOCALSTORAGE DATABASE ---
const STORAGE_PREFIX = "bill_auditor_";

function getStorageItem<T>(key: string, defaultValue: T): T {
  try {
    const val = localStorage.getItem(STORAGE_PREFIX + key);
    return val ? JSON.parse(val) : defaultValue;
  } catch (e) {
    return defaultValue;
  }
}

function setStorageItem<T>(key: string, value: T) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.error("Failed to write to localStorage:", e);
  }
}

// Initialize seed data for local storage fallback if empty
const initialUsers: Record<string, any> = {
  "demo-user": {
    id: "demo-user",
    email: "whitegamer5636@gmail.com",
    auth_provider: "email",
    created_at: new Date().toISOString(),
    subscription_tier: "free"
  }
};

// Seed utility: Ensure baseline stores exist
if (!localStorage.getItem(STORAGE_PREFIX + "users")) {
  setStorageItem("users", initialUsers);
}
if (!localStorage.getItem(STORAGE_PREFIX + "linkedAccounts")) {
  setStorageItem("linkedAccounts", {});
}
if (!localStorage.getItem(STORAGE_PREFIX + "transactions")) {
  setStorageItem("transactions", {});
}
if (!localStorage.getItem(STORAGE_PREFIX + "subscriptions")) {
  setStorageItem("subscriptions", {});
}
if (!localStorage.getItem(STORAGE_PREFIX + "alerts")) {
  setStorageItem("alerts", []);
}

// --- CORE UTILITY ALGORITHMS ---

function normalizeMerchantName(raw: string): string {
  let cleaned = raw.toUpperCase().trim();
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

  return cleaned.charAt(0) + cleaned.slice(1).toLowerCase();
}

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

function generateMockTransactions(institution: string): any[] {
  const transactions: any[] = [];
  const now = new Date();
  
  const recurringTemplates = [
    {
      raw: "Netflix.com Premium #8317",
      baseAmount: 15.49,
      newAmount: 22.99,
      category: "streaming",
      cadence: "monthly",
      day: 5
    },
    {
      raw: "SPOTIFY PREMIUM DEBIT",
      baseAmount: 10.99,
      newAmount: 12.99,
      category: "streaming",
      cadence: "monthly",
      day: 12
    },
    {
      raw: "OPENAI *CHATGPT PLUS",
      baseAmount: 20.00,
      newAmount: 20.00,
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
      baseAmount: 85.00,
      newAmount: 112.50,
      category: "utilities",
      cadence: "monthly",
      day: 15,
      fluctuating: true
    },
    {
      raw: "COMCAST CABLE WEB BILL",
      baseAmount: 69.99,
      newAmount: 89.99,
      category: "utilities",
      cadence: "monthly",
      day: 20
    }
  ];

  const nonRecurringTemplates = [
    { raw: "SAFEWAY STORES #284", amount: 48.20, category: "Groceries" },
    { raw: "STARBUCKS COFFEE CA", amount: 6.75, category: "Food & Drink" },
    { raw: "UBER RIDE TRIP HELPM", amount: 18.40, category: "Travel" },
    { raw: "CHEVRON GAS STATION", amount: 45.00, category: "Automotive" },
    { raw: "SWEETGREEN SF", amount: 15.60, category: "Food & Drink" },
    { raw: "BLUE BOTTLE COFFEE", amount: 5.25, category: "Food & Drink" }
  ];

  for (let m = 5; m >= 0; m--) {
    const targetMonthDate = new Date(now.getFullYear(), now.getMonth() - m, 1);
    
    recurringTemplates.forEach((tpl) => {
      const chargeDate = new Date(targetMonthDate.getFullYear(), targetMonthDate.getMonth(), tpl.day);
      if (chargeDate > now) return;

      let chargeAmount = tpl.baseAmount;
      if (tpl.fluctuating) {
        chargeAmount = tpl.baseAmount + (Math.sin(targetMonthDate.getMonth()) * 15);
      } else if (m <= 1) {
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

    for (let i = 0; i < 4; i++) {
      const tpl = nonRecurringTemplates[Math.floor(Math.random() * nonRecurringTemplates.length)];
      const noiseDate = new Date(targetMonthDate.getFullYear(), targetMonthDate.getMonth(), Math.floor(1 + Math.random() * 27));
      if (noiseDate > now) continue;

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

  return transactions.sort((a, b) => b.date.localeCompare(a.date));
}

function detectSubscriptions(userId: string, transactions: any[]): { subscriptions: any[]; alerts: any[] } {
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
    txs.sort((a, b) => a.date.localeCompare(b.date));
    if (txs.length < 2) return;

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

    const latestAmount = lastTx.amount;
    const priceHistory = txs.map((tx) => ({
      date: tx.date,
      amount: tx.amount
    }));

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
    const subId = `sub-${userId}-${merchant.toLowerCase().replace(/\s+/g, "-")}`;

    const uniqueAmounts = Array.from(new Set(txs.map((t) => t.amount)));
    let priceHiked = false;
    let oldAmount = latestAmount;

    if (uniqueAmounts.length > 1) {
      const previousCharges = txs.slice(0, txs.length - 1);
      const prevAvg = previousCharges.reduce((s, x) => s + x.amount, 0) / previousCharges.length;
      
      if (latestAmount > prevAvg + 0.50) {
        priceHiked = true;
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

    if (priceHiked) {
      alerts.push({
        id: `alert-${subId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        user_id: userId,
        type: 'price_increase',
        title: `Price Change Detected!`,
        message: `Your ${merchant} bill changed from $${oldAmount.toFixed(2)} to $${latestAmount.toFixed(2)}.`,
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

function detectAndMergeSubscriptions(userId: string): { subscriptions: any[]; alerts: any[] } {
  const transactions = getStorageItem<Record<string, any[]>>("transactions", {})[userId] || [];
  const { subscriptions, alerts } = detectSubscriptions(userId, transactions);
  
  const existingSubs = getStorageItem<Record<string, any[]>>("subscriptions", {})[userId] || [];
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

// --- FALLBACK HANDLER ---

async function handleClientSideFallback(urlStr: string, init?: RequestInit): Promise<Response> {
  const url = new URL(urlStr, window.location.origin);
  const path = url.pathname;
  const method = (init?.method || 'GET').toUpperCase();
  const body = init?.body ? JSON.parse(init.body as string) : {};

  console.log(`[API FALLBACK] Simulating ${method} ${path}`, { query: Object.fromEntries(url.searchParams), body });

  let status = 200;
  let data: any = {};

  if (path === "/api/auth/current") {
    const userIdHeader = init?.headers ? (init.headers as any)['x-user-id'] : null;
    const userIdQuery = url.searchParams.get("userId");
    const userId = userIdQuery || userIdHeader || null;
    
    if (userId) {
      const users = getStorageItem<Record<string, any>>("users", initialUsers);
      const user = users[userId] || null;
      data = { user };
    } else {
      data = { user: null };
    }
  } 
  
  else if (path === "/api/auth/login" && method === "POST") {
    const { email } = body;
    const users = getStorageItem<Record<string, any>>("users", initialUsers);
    
    let user = Object.values(users).find((u) => u.email.toLowerCase() === email.toLowerCase());
    
    if (!user) {
      const newId = `user-${Date.now()}`;
      user = {
        id: newId,
        email,
        auth_provider: "email",
        created_at: new Date().toISOString(),
        subscription_tier: "free"
      };
      users[newId] = user;
      setStorageItem("users", users);
    }
    data = { success: true, user };
  } 

  else if (path === "/api/auth/logout" && method === "POST") {
    data = { success: true };
  } 
  
  else if (path === "/api/auth/update-tier" && method === "POST") {
    const { userId, tier } = body;
    const users = getStorageItem<Record<string, any>>("users", initialUsers);
    if (users[userId]) {
      users[userId].subscription_tier = tier;
      setStorageItem("users", users);
      data = { success: true, user: users[userId] };
    } else {
      status = 404;
      data = { error: "User not found" };
    }
  } 
  
  else if (path === "/api/plaid/config") {
    data = { configured: false, clientId: "missing", secret: "missing" };
  } 
  
  else if (path === "/api/plaid/create-link-token" && method === "POST") {
    status = 500;
    data = { error: "Plaid is not configured in client-side fallback mode" };
  } 
  
  else if (path === "/api/plaid/accounts" && method === "GET") {
    const userId = url.searchParams.get("userId") || "demo-user";
    const accounts = getStorageItem<Record<string, any[]>>("linkedAccounts", {})[userId] || [];
    data = { accounts };
  } 
  
  else if (path === "/api/plaid/link" && method === "POST") {
    const { userId, institutionName } = body;
    if (!userId) {
      status = 400;
      data = { error: "userId is required" };
    } else {
      const accountId = `acc-${institutionName.toLowerCase().replace(/\s+/g, "-")}`;
      const linkedAccount = {
        id: accountId,
        user_id: userId,
        plaid_item_id: `item-${Date.now()}`,
        institution_name: institutionName,
        status: 'active',
        account_type: 'checking',
        last_four: Math.floor(1000 + Math.random() * 9000).toString()
      };

      const accountsStore = getStorageItem<Record<string, any[]>>("linkedAccounts", {});
      if (!accountsStore[userId]) {
        accountsStore[userId] = [];
      }

      const alreadyExists = accountsStore[userId].some((acc) => acc.id === accountId);
      if (!alreadyExists) {
        accountsStore[userId].push(linkedAccount);
        setStorageItem("linkedAccounts", accountsStore);

        // Generate transactions
        const newTxs = generateMockTransactions(institutionName).map((tx) => ({
          ...tx,
          linked_account_id: accountId
        }));
        const txsStore = getStorageItem<Record<string, any[]>>("transactions", {});
        if (!txsStore[userId]) {
          txsStore[userId] = [];
        }
        txsStore[userId] = [...txsStore[userId], ...newTxs];
        setStorageItem("transactions", txsStore);

        // Run detection
        const { subscriptions, alerts } = detectAndMergeSubscriptions(userId);
        const subsStore = getStorageItem<Record<string, any[]>>("subscriptions", {});
        subsStore[userId] = subscriptions;
        setStorageItem("subscriptions", subsStore);

        const alertsStore = getStorageItem<any[]>("alerts", []);
        const mergedAlerts = mergeNewAlerts(alertsStore, alerts);
        setStorageItem("alerts", mergedAlerts);
      }

      const finalSubs = getStorageItem<Record<string, any[]>>("subscriptions", {})[userId] || [];
      data = { success: true, linkedAccount, subscriptionsCount: finalSubs.length };
    }
  } 
  
  else if (path === "/api/plaid/disconnect" && method === "POST") {
    const { userId, accountId } = body;
    
    const accountsStore = getStorageItem<Record<string, any[]>>("linkedAccounts", {});
    if (accountsStore[userId]) {
      accountsStore[userId] = accountsStore[userId].filter((acc) => acc.id !== accountId);
      setStorageItem("linkedAccounts", accountsStore);
    }

    const txsStore = getStorageItem<Record<string, any[]>>("transactions", {});
    if (txsStore[userId]) {
      txsStore[userId] = txsStore[userId].filter((tx) => tx.linked_account_id !== accountId);
      setStorageItem("transactions", txsStore);
    }

    const { subscriptions } = detectAndMergeSubscriptions(userId);
    
    // Preserve manually added custom subscriptions (with is_custom: true)
    const subsStore = getStorageItem<Record<string, any[]>>("subscriptions", {});
    const manualSubs = (subsStore[userId] || []).filter((sub) => sub.is_custom);
    
    // Combine detected subscriptions and manual ones
    const combined = [...subscriptions];
    manualSubs.forEach((mSub) => {
      if (!combined.some((c) => c.id === mSub.id || c.merchant_normalized === mSub.merchant_normalized)) {
        combined.push(mSub);
      }
    });

    subsStore[userId] = combined;
    setStorageItem("subscriptions", subsStore);

    // Filter out any alerts that belong to this user and refer to subscriptions that no longer exist
    const remainingSubIds = new Set(combined.map((sub) => sub.id));
    const alertsStore = getStorageItem<any[]>("alerts", []);
    const filteredAlerts = alertsStore.filter((alert) => {
      if (alert.user_id !== userId) return true;
      if (alert.meta && alert.meta.subscription_id) {
        return remainingSubIds.has(alert.meta.subscription_id);
      }
      return true;
    });
    setStorageItem("alerts", filteredAlerts);

    data = { success: true };
  } 
  
  else if (path === "/api/transactions" && method === "GET") {
    const userId = url.searchParams.get("userId") || "demo-user";
    const transactions = getStorageItem<Record<string, any[]>>("transactions", {})[userId] || [];
    data = { transactions };
  } 
  
  else if (path === "/api/transactions/custom" && method === "POST") {
    const { userId, merchant_raw, amount, date, category } = body;
    
    const tx = {
      id: `tx-custom-${Date.now()}`,
      linked_account_id: "acc-custom-uploads",
      plaid_transaction_id: `plaid-custom-${Date.now()}`,
      merchant_raw,
      amount: parseFloat(amount),
      date,
      category: category || "other"
    };

    const txsStore = getStorageItem<Record<string, any[]>>("transactions", {});
    if (!txsStore[userId]) {
      txsStore[userId] = [];
    }
    txsStore[userId].push(tx);
    setStorageItem("transactions", txsStore);

    const { subscriptions, alerts } = detectAndMergeSubscriptions(userId);
    const subsStore = getStorageItem<Record<string, any[]>>("subscriptions", {});
    subsStore[userId] = subscriptions;
    setStorageItem("subscriptions", subsStore);

    const alertsStore = getStorageItem<any[]>("alerts", []);
    const mergedAlerts = mergeNewAlerts(alertsStore, alerts);
    setStorageItem("alerts", mergedAlerts);

    data = { success: true, transaction: tx, detectedCount: subscriptions.length };
  } 
  
  else if (path === "/api/subscriptions" && method === "GET") {
    const userId = url.searchParams.get("userId") || "demo-user";
    const { subscriptions } = detectAndMergeSubscriptions(userId);
    
    const subsStore = getStorageItem<Record<string, any[]>>("subscriptions", {});
    const manualSubs = (subsStore[userId] || []).filter((sub) => sub.is_custom);
    
    const combined = [...subscriptions];
    manualSubs.forEach((mSub) => {
      if (!combined.some((c) => c.id === mSub.id || c.merchant_normalized === mSub.merchant_normalized)) {
        combined.push(mSub);
      }
    });

    subsStore[userId] = combined;
    setStorageItem("subscriptions", subsStore);

    data = { subscriptions: combined };
  } 
  
  else if (path === "/api/subscriptions/update-status" && method === "POST") {
    const { userId, subscriptionId, status: newStatus } = body;
    const subsStore = getStorageItem<Record<string, any[]>>("subscriptions", {});
    
    if (subsStore[userId]) {
      const subIndex = subsStore[userId].findIndex((sub) => sub.id === subscriptionId);
      if (subIndex !== -1) {
        subsStore[userId][subIndex].user_status = newStatus;
        setStorageItem("subscriptions", subsStore);
        data = { success: true, subscription: subsStore[userId][subIndex] };
      } else {
        status = 404;
        data = { error: "Subscription not found" };
      }
    } else {
      status = 404;
      data = { error: "Subscription not found" };
    }
  } 
  
  else if (path === "/api/alerts" && method === "GET") {
    const userId = url.searchParams.get("userId") || "demo-user";
    const alertsStore = getStorageItem<any[]>("alerts", []);
    const userAlerts = alertsStore.filter((a) => a.user_id === userId);
    data = { alerts: userAlerts };
  } 
  
  else if (path === "/api/alerts/read" && method === "POST") {
    const { alertId } = body;
    const alertsStore = getStorageItem<any[]>("alerts", []);
    const idx = alertsStore.findIndex((a) => a.id === alertId);
    if (idx !== -1) {
      alertsStore[idx].read = true;
      setStorageItem("alerts", alertsStore);
      data = { success: true };
    } else {
      status = 404;
      data = { error: "Alert not found" };
    }
  } 
  
  else if (path === "/api/alerts/clear" && method === "POST") {
    const { userId } = body;
    const alertsStore = getStorageItem<any[]>("alerts", []);
    const remaining = alertsStore.filter((a) => a.user_id !== userId);
    setStorageItem("alerts", remaining);
    data = { success: true };
  } 
  
  else if (path === "/api/gemini/cancel-script" && method === "POST") {
    const { merchant, reason, billingAmount, userEmail, category } = body;
    
    const isUtility = category === 'utilities' || 
      ["pge", "comcast", "xfinity", "utility", "electric", "power", "water", "gas", "internet", "cable", "trash"].some(keyword => merchant.toLowerCase().includes(keyword));

    const isTransactional = ["mcdonald", "starbucks", "kfc", "sweetgreen", "blue bottle", "cafe", "restaurant", "food", "dining", "coffee", "target", "costco", "walmart", "grocery", "safeway", "supermarket", "retail", "shop", "boutique", "market", "uber", "lyft", "airline", "airways", "flight", "hotel", "motel", "travel", "transit", "taxi"].some(keyword => merchant.toLowerCase().includes(keyword));

    let fallbackScript = "";
    let tips: string[] = [];

    if (isUtility) {
      fallbackScript = `Subject: Inquiry Regarding Price Increase & Rate Relief Options - Account under ${userEmail}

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
      tips = [
        "This is a utility tied to your service address — you cannot cancel it, but you can dispute or negotiate the rate.",
        "Call and request to speak to a Billing Supervisor or Rate Specialist. Specifically ask: 'Are there any rate assistance programs, such as CARE or FERA, that I might qualify for?'",
        "Ask for a free Home Energy Audit to discover where you can reduce consumption to lower the bill naturally."
      ];
    } else if (isTransactional) {
      fallbackScript = `Subject: Budget Optimization Advice for ${merchant}

To optimize your expenses at ${merchant}, consider the following budgeting template:

1. Frequency Tracking: Log your visits or purchases at ${merchant} over the last 30 days.
2. Savings Target: Try to reduce your spending at ${merchant} by 20% next month by preparing alternatives at home or scheduling purchases in advance.
3. Loyalty Program: Check if ${merchant} offers a free customer rewards or loyalty app where you can earn cashback, points, or order discounts on your necessary purchases.

Since this is a physical merchant/store rather than a recurring digital subscription, there is no formal cancellation process or subscription contract.`;
      tips = [
        "This is a transactional physical merchant, not a recurring digital subscription. You cannot cancel it via an online subscription portal.",
        "Check if they have a mobile app or loyalty rewards program to earn points or discounts on necessary visits.",
        "Focus on budget tracking and setting a monthly spending limit for discretionary dining or shopping."
      ];
    } else {
      fallbackScript = `Subject: Request to Cancel My Subscription - ${merchant}

Dear ${merchant} Billing Support,

I am writing to formally request the immediate cancellation of my subscription for ${merchant}, currently billed at $${billingAmount}/month under the email address (${userEmail}). 

Due to recent changes in my personal budget and overlapping software costs (specifically tracking my rising AI tool stack), I am trimming down my monthly expenses.

Please confirm that:
1. My subscription has been cancelled and no further recurring charges will be processed.
2. I will retain access to the services through the end of my current paid billing cycle.

Thank you for your assistance.

Sincerely,
[Your Name]`;
      tips = [
        "Mention that you are switching to a free alternative because of budget rules.",
        "Be polite but firm: customer agents are trained to offer high retention discounts. Ask: 'Do you have any ongoing promotion or loyalty discount that could lower my rate?'",
        "If they refuse, complete the cancellation and look for the confirmation email immediately."
      ];
    }

    data = { script: fallbackScript, tips, isAI: false };
  }

  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

// --- MONKEY-PATCH GLOBAL FETCH ---

const originalFetch = window.fetch;

try {
  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const url = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : input.url);
    
    if (url.startsWith('/api/')) {
      try {
        const response = await originalFetch(input, init);
        const contentType = response.headers.get('content-type') || '';
        
        // If we got a 404 HTML fallback page or bad gateway / error status from hosting, trigger fallback
        if (contentType.includes('text/html') || response.status >= 400) {
          return await handleClientSideFallback(url, init);
        }
        
        return response;
      } catch (err) {
        console.warn("Express backend server offline or unreachable. Triggering offline localStorage simulation engine:", err);
        return await handleClientSideFallback(url, init);
      }
    }
    
    return originalFetch(input, init);
  };
} catch (e) {
  console.warn("Failed to monkey-patch window.fetch. This is expected in sandboxed preview iframes. The live Express server will handle requests directly instead.", e);
}
