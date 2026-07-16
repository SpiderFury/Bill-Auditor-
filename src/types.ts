export interface User {
  id: string;
  email: string;
  auth_provider: string;
  created_at: string;
  subscription_tier: 'free' | 'paid';
  name?: string;
}

export interface LinkedAccount {
  id: string;
  user_id: string;
  plaid_item_id: string;
  institution_name: string;
  status: 'active' | 'disconnected';
  account_type: string;
  last_four: string;
  account_holder_name?: string;
}

export interface Transaction {
  id: string;
  linked_account_id: string;
  plaid_transaction_id: string;
  merchant_raw: string;
  amount: number;
  date: string;
  category: string;
}

export interface PriceHistoryItem {
  date: string;
  amount: number;
}

export interface DetectedSubscription {
  id: string;
  user_id: string;
  merchant_normalized: string;
  category: 'streaming' | 'ai_tools' | 'fitness' | 'utilities' | 'other';
  amount: number;
  cadence: 'weekly' | 'monthly' | 'annual';
  next_expected_date: string;
  first_seen_date: string;
  last_charged_date: string;
  price_history: PriceHistoryItem[];
  user_status: 'active' | 'flagged_unused' | 'cancelled' | 'ignored';
  is_custom?: boolean;
}

export interface CancellationGuide {
  merchant_normalized: string;
  method: 'deep_link' | 'phone' | 'chat' | 'mail';
  instructions: string;
  phone_number?: string;
  url?: string;
  script_tip?: string;
  is_verified?: boolean;
  difficulty?: 'Easy' | 'Requires a call' | 'Requires an account visit' | 'Hard' | string;
}

export interface AlertNotification {
  id: string;
  user_id: string;
  type: 'price_increase' | 'price_decrease' | 'new_subscription' | 'upcoming_charge';
  title: string;
  message: string;
  date: string;
  read: boolean;
  meta?: {
    subscription_id?: string;
    merchant?: string;
    old_amount?: number;
    new_amount?: number;
  };
}

export interface Feedback {
  id: string;
  confusing: string;
  like: string;
  timestamp: string;
  userEmail?: string;
}

export interface NegotiationLog {
  id: string;
  subscription_id: string;
  merchant: string;
  did_call: boolean;
  outcome: 'Saved money' | 'No change' | 'Cancelled' | 'Still pending';
  original_amount: number;
  new_amount?: number;
  savings_amount: number;
  timestamp: string;
  user_id: string;
}

