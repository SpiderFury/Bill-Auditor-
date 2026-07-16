import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Sparkles, 
  Tv, 
  Dumbbell, 
  Lightbulb, 
  Layers, 
  ArrowUpDown, 
  Clock,
  ChevronRight
} from 'lucide-react';
import { DetectedSubscription } from '../types';

interface SubscriptionListProps {
  subscriptions: DetectedSubscription[];
  onSelect: (sub: DetectedSubscription) => void;
  selectedSubId?: string;
  negotiations?: any[];
}

type SortOption = 'amount-desc' | 'amount-asc' | 'date-asc' | 'name-asc';

export default function SubscriptionList({ subscriptions, onSelect, selectedSubId, negotiations }: SubscriptionListProps) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('amount-desc');

  // Simple clean text labels instead of icons
  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'ai_tools': return 'AI';
      case 'streaming': return 'Stream';
      case 'fitness': return 'Fit';
      case 'utilities': return 'Util';
      default: return 'Misc';
    }
  };

  // Plain monochrome icons or letters
  const getBrandIcon = (merchant: string) => {
    const m = merchant.toLowerCase();
    if (m.includes('chatgpt') || m.includes('openai')) return 'AI';
    if (m.includes('claude') || m.includes('anthropic')) return 'CL';
    if (m.includes('midjourney')) return 'MJ';
    if (m.includes('perplexity')) return 'PX';
    if (m.includes('cursor')) return 'CU';
    if (m.includes('netflix')) return 'NX';
    if (m.includes('spotify')) return 'SP';
    if (m.includes('equinox')) return 'EQ';
    if (m.includes('comcast') || m.includes('xfinity')) return 'CC';
    if (m.includes('amazon')) return 'AZ';
    return m.substring(0, 2).toUpperCase();
  };

  // Filter subscriptions
  const filteredSubs = subscriptions.filter((sub) => {
    if (sub.user_status === 'ignored') return false;
    if (activeCategory === 'all') return true;
    return sub.category === activeCategory;
  });

  // Sort subscriptions
  const sortedSubs = [...filteredSubs].sort((a, b) => {
    if (sortBy === 'amount-desc') return b.amount - a.amount;
    if (sortBy === 'amount-asc') return a.amount - b.amount;
    if (sortBy === 'date-asc') return a.next_expected_date.localeCompare(b.next_expected_date);
    return a.merchant_normalized.localeCompare(b.merchant_normalized);
  });

  // Totals calculations
  const totalMonthlySpend = subscriptions
    .filter(s => s.user_status !== 'cancelled' && s.user_status !== 'ignored')
    .reduce((sum, s) => {
      let monthlyVal = s.amount;
      if (s.cadence === 'weekly') monthlyVal = s.amount * 4.33;
      if (s.cadence === 'annual') monthlyVal = s.amount / 12;
      return sum + monthlyVal;
    }, 0);

  const aiToolsCount = subscriptions.filter(s => s.category === 'ai_tools' && s.user_status !== 'cancelled' && s.user_status !== 'ignored').length;

  const totalSavingsThisMonth = (negotiations || []).filter(n => {
    if (!n.timestamp) return false;
    const negDate = new Date(n.timestamp);
    const now = new Date();
    return negDate.getMonth() === now.getMonth() && negDate.getFullYear() === now.getFullYear();
  }).reduce((sum, n) => sum + (n.savings_amount || 0), 0);

  return (
    <div className="space-y-5 font-sans">
      {/* Monthly Summary Cards (Dashboard Header) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 text-left shadow-sm">
          <span className="text-[9px] font-bold font-sans uppercase tracking-wider text-slate-400">Monthly Spending</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold font-sans text-slate-800">${totalMonthlySpend.toFixed(2)}</span>
            <span className="text-[10px] font-sans text-slate-400">/mo</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2.5 text-[9px] font-sans text-slate-500">
            <Clock className="w-3 h-3 text-emerald-600" />
            <span>{subscriptions.filter(s => s.user_status !== 'cancelled' && s.user_status !== 'ignored').length} Active Commits</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 text-left shadow-sm">
          <span className="text-[9px] font-bold font-sans uppercase tracking-wider text-slate-400">AI Apps</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold font-sans text-slate-800">{aiToolsCount}</span>
            <span className="text-[10px] font-sans text-slate-400">Active</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2.5 text-[9px] font-sans text-slate-500">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
            <span>SaaS Sprawl Detector</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 text-left shadow-sm">
          <span className="text-[9px] font-bold font-sans uppercase tracking-wider text-slate-400">Negotiation Savings</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold font-sans text-emerald-600">${totalSavingsThisMonth.toFixed(2)}</span>
            <span className="text-[10px] font-sans text-slate-400">/mo saved</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2.5 text-[9px] font-sans text-slate-500">
            <Sparkles className="w-3 h-3 text-emerald-500" />
            <span>{(negotiations || []).length} Logged Runs</span>
          </div>
        </div>
      </div>

      {/* Categories & Filter Headers */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold font-sans uppercase tracking-wider text-slate-500">Subscriptions</span>
          
          {/* Sorting Dropdown */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-2.5 py-1 rounded-lg shadow-sm">
            <ArrowUpDown className="w-3 h-3 text-slate-400" />
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="text-[10px] font-sans text-slate-600 bg-transparent border-none outline-none cursor-pointer"
            >
              <option value="amount-desc">Sort: Highest Cost</option>
              <option value="amount-asc">Sort: Lowest Cost</option>
              <option value="date-asc">Sort: Due Date</option>
              <option value="name-asc">Sort: Merchant A-Z</option>
            </select>
          </div>
        </div>

        {/* Scrollable Horizontal Category Selectors */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
          {[
            { id: 'all', label: 'All Commits' },
            { id: 'ai_tools', label: 'AI Stack' },
            { id: 'streaming', label: 'Streaming' },
            { id: 'fitness', label: 'Fitness' },
            { id: 'utilities', label: 'Utilities' },
          ].map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-sans uppercase tracking-wider border whitespace-nowrap transition-all cursor-pointer ${
                  isSelected 
                    ? 'bg-emerald-600 border-emerald-600 text-white font-bold shadow-sm' 
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 shadow-sm'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subscriptions Grid / List */}
      <div className="space-y-2">
        {sortedSubs.length === 0 ? (
          <div className="text-center py-10 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <h4 className="text-xs font-bold font-sans uppercase tracking-wider text-slate-800">No Audits Found</h4>
            <p className="text-[11px] text-slate-400 font-sans mt-1 max-w-xs mx-auto">
              {activeCategory === 'all' 
                ? 'Link accounts to trigger background transaction parsing and discover subscription records.'
                : `No active subscription records matched the ${activeCategory} category filter.`}
            </p>
          </div>
        ) : (
          sortedSubs.map((sub) => {
            const isSelected = selectedSubId === sub.id;
            const isAI = sub.category === 'ai_tools';
            
            // Check if price changed vs history
            const hasPriceIncrease = sub.price_history && sub.price_history.length > 1 && 
              sub.price_history[sub.price_history.length - 1].amount > sub.price_history[sub.price_history.length - 2].amount;

            const hasPriceDecrease = sub.price_history && sub.price_history.length > 1 && 
              sub.price_history[sub.price_history.length - 1].amount < sub.price_history[sub.price_history.length - 2].amount;

            return (
              <motion.div
                key={sub.id}
                onClick={() => onSelect(sub)}
                className={`group flex items-center justify-between p-3.5 border transition-all duration-150 cursor-pointer text-left relative overflow-hidden rounded-2xl ${
                  isSelected 
                    ? 'bg-emerald-50/50 border-emerald-400 ring-1 ring-emerald-400 shadow-sm' 
                    : 'bg-white hover:bg-slate-50/80 border-slate-150 shadow-sm'
                }`}
                whileHover={{ y: -0.5 }}
                whileTap={{ scale: 0.99 }}
              >
                <div className="flex items-center gap-3">
                  {/* Small square placeholder code */}
                  <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-sans font-bold text-slate-600 shrink-0">
                    {getBrandIcon(sub.merchant_normalized)}
                  </div>

                  {/* Merchant Details */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-800 truncate">
                        {sub.merchant_normalized}
                      </span>
                      {hasPriceIncrease && (
                        <span className="px-2 py-0.5 border border-rose-200 bg-rose-50 text-rose-600 text-[8px] font-bold font-sans uppercase rounded-full animate-pulse">
                          HIKE DETECTED
                        </span>
                      )}
                      {hasPriceDecrease && (
                        <span className="px-2 py-0.5 border border-emerald-200 bg-emerald-50 text-emerald-600 text-[8px] font-bold font-sans uppercase rounded-full animate-pulse">
                          PRICE DECREASE
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-slate-400 font-sans uppercase">
                        [{getCategoryLabel(sub.category)}]
                      </span>
                      <span className="text-[9px] text-slate-300 font-sans">•</span>
                      <span className="text-[10px] text-slate-400 font-sans">
                        DUE {new Date(sub.next_expected_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Amount / Action Panel Right */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className={`text-xs font-bold font-sans flex items-center justify-end gap-1 ${
                      hasPriceIncrease ? 'text-rose-600' : hasPriceDecrease ? 'text-emerald-600' : 'text-slate-800'
                    }`}>
                      {hasPriceIncrease && <span className="text-[9px]">▲</span>}
                      {hasPriceDecrease && <span className="text-[9px]">▼</span>}
                      <span>${sub.amount.toFixed(2)}</span>
                    </div>
                    <div className="text-[9px] font-sans text-slate-400 uppercase tracking-wider">
                      /{sub.cadence}
                    </div>
                  </div>
                  
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-400 transition-colors" />
                </div>

                {/* Status indicator badges */}
                {sub.user_status === 'flagged_unused' && (
                  <div className="absolute right-12 bottom-1 text-[8px] font-bold font-sans tracking-wider px-1.5 py-0.5 bg-amber-50 text-amber-600 border border-amber-200 rounded-md">
                    UNUSED
                  </div>
                )}
                {sub.user_status === 'cancelled' && (
                  <div className="absolute right-12 bottom-1 text-[8px] font-bold font-sans tracking-wider px-1.5 py-0.5 bg-slate-100 text-slate-400 border border-slate-200 rounded-md line-through">
                    CANCELLED
                  </div>
                )}
                {sub.user_status === 'ignored' && (
                  <div className="absolute right-12 bottom-1 text-[8px] font-bold font-sans tracking-wider px-1.5 py-0.5 bg-slate-100 text-slate-500 border border-slate-200 rounded-md">
                    IGNORED
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>
    </div>
  );
}
