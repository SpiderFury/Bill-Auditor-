import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Sparkles, TrendingUp, HelpCircle, Shield, AlertTriangle } from 'lucide-react';

interface LandingPageProps {
  onTryDemo: () => void;
}

export default function LandingPage({ onTryDemo }: LandingPageProps) {
  // Static preview subscriptions matching the exact style of the app
  const staticPreviews = [
    {
      id: 'static-netflix',
      merchant: 'Netflix Inc',
      brandLetter: 'NX',
      category: 'Stream',
      amount: 15.49,
      cadence: 'monthly',
      dueDate: 'DUE JUL 24',
      badge: { text: 'HIKE DETECTED', type: 'hike' },
    },
    {
      id: 'static-openai',
      merchant: 'OPENAI *CHATGPT PLUS',
      brandLetter: 'AI',
      category: 'AI',
      amount: 20.00,
      cadence: 'monthly',
      dueDate: 'DUE JUL 28',
      badge: { text: 'UNUSED', type: 'unused' },
    },
    {
      id: 'static-spotify',
      merchant: 'Spotify Premium',
      brandLetter: 'SP',
      category: 'Stream',
      amount: 11.99,
      cadence: 'monthly',
      dueDate: 'DUE AUG 02',
      badge: { text: 'ACTIVE', type: 'active' },
    },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-8 py-4 sm:py-8 font-sans">
      {/* Title & Headline Header Block */}
      <div className="text-center space-y-4">
        {/* Decorative Badge */}
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-[#d97706] rounded-sm text-[10px] font-mono uppercase tracking-widest font-bold">
          <Sparkles className="w-3 h-3 animate-pulse" />
          SYSTEM_READY: AUDITOR V1
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-100 uppercase font-sans">
          Find and cancel subscriptions <br />
          <span className="text-[#d97706]">you forgot you're paying for</span>
        </h1>

        <p className="text-xs sm:text-sm text-zinc-400 font-sans leading-relaxed max-w-xl mx-auto font-normal">
          People lose track of $10–20/month subscriptions across streaming services, AI tools, gym memberships, and premium apps, leading to hundreds of dollars in wasted spending every year. 
          Bill Auditor connects securely to trace recurring charge patterns, instantly flag redundant services, and auto-draft optimization and cancellation scripts tailored to each vendor's policies.
        </p>
      </div>

      {/* Interactive CTA */}
      <div className="flex justify-center pt-2">
        <button
          onClick={onTryDemo}
          className="group px-6 py-3 bg-[#d97706] hover:bg-amber-600 text-black text-xs font-bold uppercase tracking-wider font-mono rounded-sm flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-amber-900/15"
        >
          <span>TRY THE DEMO</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Static Subscription Previews */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
          <span className="text-[10px] font-bold font-mono uppercase tracking-widest text-zinc-400">
            DEMO PREVIEW: SYSTEM CAPABILITIES
          </span>
          <span className="text-[9px] font-mono text-zinc-600 uppercase">
            3 mock traces active
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {staticPreviews.map((sub, idx) => (
            <motion.div
              key={sub.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1, duration: 0.2 }}
              className="group flex items-center justify-between p-3.5 bg-[#121214] border border-zinc-800 rounded-sm text-left relative overflow-hidden"
            >
              <div className="flex items-center gap-3">
                {/* Brand letter icon placeholder */}
                <div className="w-8 h-8 rounded-sm bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[10px] font-mono text-zinc-400 shrink-0">
                  {sub.brandLetter}
                </div>

                {/* Info block */}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-zinc-100">
                      {sub.merchant}
                    </span>
                    {sub.badge.type === 'hike' && (
                      <span className="px-1 py-0.5 border border-[#d97706] bg-[#d97706]/15 text-[#d97706] text-[8px] font-bold font-mono uppercase rounded-sm animate-pulse">
                        {sub.badge.text}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-zinc-500 font-mono uppercase">
                      [{sub.category}]
                    </span>
                    <span className="text-[9px] text-zinc-600 font-mono">•</span>
                    <span className="text-[10px] text-zinc-500 font-mono uppercase">
                      {sub.dueDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Price / status area */}
              <div className="flex items-center gap-3.5 shrink-0">
                <div className="text-right">
                  <div className="text-xs font-bold text-zinc-100 font-mono">
                    ${sub.amount.toFixed(2)}
                  </div>
                  <div className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider">
                    /{sub.cadence}
                  </div>
                </div>
                
                {/* Visual arrow indicator */}
                <div className="w-4 h-4 text-zinc-700 font-mono text-xs flex items-center justify-center select-none">
                  &gt;
                </div>
              </div>

              {/* Status indicator badges absolute */}
              {sub.badge.type === 'unused' && (
                <div className="absolute right-12 bottom-1 text-[8px] font-bold font-mono tracking-wider px-1 bg-[#d97706]/10 text-[#d97706] border border-[#d97706]/30 rounded-sm">
                  {sub.badge.text}
                </div>
              )}
              {sub.badge.type === 'active' && (
                <div className="absolute right-12 bottom-1 text-[8px] font-bold font-mono tracking-wider px-1 bg-zinc-900 text-zinc-400 border border-zinc-800 rounded-sm">
                  {sub.badge.text}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Trust & Simulation Badges Footer Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
        <div className="bg-[#121214] border border-zinc-800/60 p-3 rounded-sm flex items-start gap-2.5 text-left font-mono">
          <Shield className="w-4 h-4 text-[#d97706] shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold text-zinc-300 uppercase">Secure Linkage</div>
            <div className="text-[9px] text-zinc-500 mt-0.5 leading-relaxed">Read-only simulation via sandbox endpoints. No real bank logins needed.</div>
          </div>
        </div>

        <div className="bg-[#121214] border border-zinc-800/60 p-3 rounded-sm flex items-start gap-2.5 text-left font-mono">
          <TrendingUp className="w-4 h-4 text-[#d97706] shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold text-zinc-300 uppercase">Hike Protection</div>
            <div className="text-[9px] text-zinc-500 mt-0.5 leading-relaxed">Monitors price shift deviations automatically across historical subscriptions.</div>
          </div>
        </div>

        <div className="bg-[#121214] border border-zinc-800/60 p-3 rounded-sm flex items-start gap-2.5 text-left font-mono">
          <Sparkles className="w-4 h-4 text-[#d97706] shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold text-zinc-300 uppercase">AI Cancellation</div>
            <div className="text-[9px] text-zinc-500 mt-0.5 leading-relaxed">Generates optimized call or email scripts leveraging Gemini intelligence.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
