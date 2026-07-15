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
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full text-[10px] font-sans uppercase tracking-wider font-bold">
          <Sparkles className="w-3 h-3 text-emerald-500 animate-pulse" />
          SYSTEM STATUS: READY
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-800 uppercase font-sans">
          Find and cancel subscriptions <br />
          <span className="text-emerald-600">you forgot you're paying for</span>
        </h1>

        <p className="text-xs sm:text-sm text-slate-500 font-sans leading-relaxed max-w-xl mx-auto font-normal">
          People lose track of $10–20/month subscriptions across streaming services, AI tools, gym memberships, and premium apps, leading to hundreds of dollars in wasted spending every year. 
          Bill Auditor connects securely to trace recurring charge patterns, instantly flag redundant services, and auto-draft optimization and cancellation scripts tailored to each vendor's policies.
        </p>
      </div>

      {/* Interactive CTA */}
      <div className="flex justify-center pt-2">
        <button
          onClick={onTryDemo}
          className="group px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider font-sans rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-emerald-600/10"
        >
          <span>TRY THE DEMO</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Static Subscription Previews */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="text-[10px] font-bold font-sans uppercase tracking-widest text-slate-400">
            DEMO PREVIEW: CAPABILITIES
          </span>
          <span className="text-[9px] font-sans text-slate-400 uppercase">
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
              className="group flex items-center justify-between p-3.5 bg-white border border-slate-200 rounded-2xl text-left relative overflow-hidden shadow-sm"
            >
              <div className="flex items-center gap-3">
                {/* Brand letter icon placeholder */}
                <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-sans font-bold text-slate-600 shrink-0">
                  {sub.brandLetter}
                </div>

                {/* Info block */}
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      {sub.merchant}
                    </span>
                    {sub.badge.type === 'hike' && (
                      <span className="px-2 py-0.5 border border-amber-200 bg-amber-50 text-amber-700 text-[8px] font-bold font-sans uppercase rounded-full animate-pulse">
                        {sub.badge.text}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-slate-400 font-sans uppercase">
                      [{sub.category}]
                    </span>
                    <span className="text-[9px] text-slate-300 font-sans">•</span>
                    <span className="text-[10px] text-slate-400 font-sans uppercase">
                      {sub.dueDate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Price / status area */}
              <div className="flex items-center gap-3.5 shrink-0">
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-800 font-sans">
                    ${sub.amount.toFixed(2)}
                  </div>
                  <div className="text-[9px] font-sans text-slate-400 uppercase tracking-wider">
                    /{sub.cadence}
                  </div>
                </div>
                
                {/* Visual arrow indicator */}
                <div className="w-4 h-4 text-slate-300 font-sans text-xs flex items-center justify-center select-none">
                  &gt;
                </div>
              </div>

              {/* Status indicator badges absolute */}
              {sub.badge.type === 'unused' && (
                <div className="absolute right-12 bottom-1 text-[8px] font-bold font-sans tracking-wider px-1.5 py-0.5 bg-amber-50 text-amber-600 border border-amber-200 rounded-md">
                  {sub.badge.text}
                </div>
              )}
              {sub.badge.type === 'active' && (
                <div className="absolute right-12 bottom-1 text-[8px] font-bold font-sans tracking-wider px-1.5 py-0.5 bg-slate-100 text-slate-600 border border-slate-200 rounded-md">
                  {sub.badge.text}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Trust & Simulation Badges Footer Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl flex items-start gap-2.5 text-left font-sans shadow-sm">
          <Shield className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold text-slate-700 uppercase">Secure Linkage</div>
            <div className="text-[9px] text-slate-400 mt-0.5 leading-relaxed">Read-only simulation via sandbox endpoints. No real bank logins needed.</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl flex items-start gap-2.5 text-left font-sans shadow-sm">
          <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold text-slate-700 uppercase">Hike Protection</div>
            <div className="text-[9px] text-slate-400 mt-0.5 leading-relaxed">Monitors price shift deviations automatically across historical subscriptions.</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl flex items-start gap-2.5 text-left font-sans shadow-sm">
          <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-[10px] font-bold text-slate-700 uppercase">AI Cancellation</div>
            <div className="text-[9px] text-slate-400 mt-0.5 leading-relaxed">Generates optimized call or email scripts leveraging Gemini intelligence.</div>
          </div>
        </div>
      </div>
    </div>
  );
}
