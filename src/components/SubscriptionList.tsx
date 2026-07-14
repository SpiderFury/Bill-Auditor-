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
}

type SortOption = 'amount-desc' | 'amount-asc' | 'date-asc' | 'name-asc';

export default function SubscriptionList({ subscriptions, onSelect, selectedSubId }: SubscriptionListProps) {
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

  return (
    <div className="space-y-5 font-sans">
      {/* Monthly Summary Cards (Dashboard Header) */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-[#121214] border border-zinc-800 rounded-sm p-4 text-left">
          <span className="text-[9px] font-bold font-mono uppercase tracking-wider text-zinc-500">Committed Outflow (Est)</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold font-mono text-[#f4f4f6]">${totalMonthlySpend.toFixed(2)}</span>
            <span className="text-[10px] font-mono text-zinc-500">/mo</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2.5 text-[9px] font-mono text-zinc-500">
            <Clock className="w-3 h-3 text-[#d97706]" />
            <span>{subscriptions.filter(s => s.user_status !== 'cancelled' && s.user_status !== 'ignored').length} Active Commits</span>
          </div>
        </div>

        <div className="bg-[#121214] border border-zinc-800 rounded-sm p-4 text-left">
          <span className="text-[9px] font-bold font-mono uppercase tracking-wider text-zinc-500">AI Tool Redundancy</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-xl font-bold font-mono text-[#f4f4f6]">{aiToolsCount}</span>
            <span className="text-[10px] font-mono text-zinc-500">Active</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2.5 text-[9px] font-mono text-zinc-500">
            <span className="w-1.5 h-1.5 bg-[#d97706] rounded-full" />
            <span>SaaS Sprawl Detector</span>
          </div>
        </div>
      </div>

      {/* Categories & Filter Headers */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold font-mono uppercase tracking-widest text-zinc-300">Subscription Ledger</span>
          
          {/* Sorting Dropdown */}
          <div className="flex items-center gap-1.5 bg-[#121214] border border-zinc-800 px-2.5 py-1 rounded-sm">
            <ArrowUpDown className="w-3 h-3 text-zinc-500" />
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="text-[10px] font-mono text-zinc-300 bg-transparent border-none outline-none cursor-pointer"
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
                className={`px-3 py-1.5 rounded-sm text-[10px] font-mono uppercase tracking-wider border whitespace-nowrap transition-all cursor-pointer ${
                  isSelected 
                    ? 'bg-[#d97706] border-[#d97706] text-black font-bold' 
                    : 'bg-transparent border-zinc-800 text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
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
          <div className="text-center py-10 bg-[#121214] border border-zinc-800 rounded-sm p-6">
            <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-zinc-300">No Audits Found</h4>
            <p className="text-[11px] text-zinc-500 font-mono mt-1 max-w-xs mx-auto">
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
                className={`group flex items-center justify-between p-3.5 border transition-all duration-150 cursor-pointer text-left relative overflow-hidden rounded-sm ${
                  isSelected 
                    ? 'bg-[#18181b] border-[#d97706]' 
                    : 'bg-[#121214] hover:bg-[#161619] border-zinc-800 hover:border-zinc-700'
                }`}
                whileHover={{ y: -0.5 }}
                whileTap={{ scale: 0.99 }}
              >
                <div className="flex items-center gap-3">
                  {/* Small square placeholder code */}
                  <div className="w-8 h-8 rounded-sm bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[10px] font-mono text-zinc-400 shrink-0">
                    {getBrandIcon(sub.merchant_normalized)}
                  </div>

                  {/* Merchant Details */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-zinc-100 truncate">
                        {sub.merchant_normalized}
                      </span>
                      {hasPriceIncrease && (
                        <span className="px-1 py-0.5 border border-red-500/50 bg-red-950/20 text-red-400 text-[8px] font-bold font-mono uppercase rounded-sm animate-pulse">
                          HIKE DETECTED
                        </span>
                      )}
                      {hasPriceDecrease && (
                        <span className="px-1 py-0.5 border border-emerald-500/50 bg-emerald-950/20 text-emerald-400 text-[8px] font-bold font-mono uppercase rounded-sm animate-pulse">
                          PRICE DECREASE
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-zinc-500 font-mono uppercase">
                        [{getCategoryLabel(sub.category)}]
                      </span>
                      <span className="text-[9px] text-zinc-600 font-mono">•</span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        DUE {new Date(sub.next_expected_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Amount / Action Panel Right */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className={`text-xs font-bold font-mono flex items-center justify-end gap-1 ${
                      hasPriceIncrease ? 'text-red-400' : hasPriceDecrease ? 'text-emerald-400' : 'text-zinc-100'
                    }`}>
                      {hasPriceIncrease && <span className="text-[9px]">▲</span>}
                      {hasPriceDecrease && <span className="text-[9px]">▼</span>}
                      <span>${sub.amount.toFixed(2)}</span>
                    </div>
                    <div className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">
                      /{sub.cadence}
                    </div>
                  </div>
                  
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
                </div>

                {/* Status indicator badges */}
                {sub.user_status === 'flagged_unused' && (
                  <div className="absolute right-12 bottom-1 text-[8px] font-bold font-mono tracking-wider px-1 bg-[#d97706]/10 text-[#d97706] border border-[#d97706]/30 rounded-sm">
                    UNUSED
                  </div>
                )}
                {sub.user_status === 'cancelled' && (
                  <div className="absolute right-12 bottom-1 text-[8px] font-bold font-mono tracking-wider px-1 bg-zinc-950 text-zinc-500 border border-zinc-800 rounded-sm line-through">
                    CANCELLED
                  </div>
                )}
                {sub.user_status === 'ignored' && (
                  <div className="absolute right-12 bottom-1 text-[8px] font-bold font-mono tracking-wider px-1 bg-zinc-950 text-zinc-500 border border-zinc-800 rounded-sm">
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
