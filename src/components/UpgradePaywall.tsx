import React from 'react';
import { Check, Shield, ArrowRight, X } from 'lucide-react';

interface UpgradePaywallProps {
  onUpgradeComplete: () => void;
  onClose?: () => void;
}

export default function UpgradePaywall({ onUpgradeComplete, onClose }: UpgradePaywallProps) {
  return (
    <div className="bg-[#121214] rounded-sm border border-zinc-800 overflow-hidden max-w-md w-full font-sans text-left relative text-[#f4f4f6]">
      {onClose && (
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 w-7 h-7 bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 flex items-center justify-center rounded-sm transition-colors cursor-pointer z-10"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Hero Banner Header */}
      <div className="bg-[#161619] p-6 border-b border-zinc-800 text-center">
        <div className="inline-flex items-center gap-1.5 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded-sm text-[9px] font-bold text-zinc-400 uppercase tracking-widest mb-3 font-mono">
          FLAT AUDIT SUBSCRIPTION RATE
        </div>
        
        <h3 className="text-sm font-bold font-mono uppercase tracking-widest text-zinc-100">Upgrade to Auditor Pro</h3>
        <p className="text-[11px] text-zinc-500 mt-1 max-w-[280px] mx-auto leading-relaxed font-mono">
          Activate instant server-side price hike notifications, retention bypass guides, and unlimited Gemini dispute scripting drafts.
        </p>

        {/* Pricing tag */}
        <div className="mt-5 flex items-baseline justify-center gap-1 font-mono">
          <span className="text-3xl font-bold text-[#f4f4f6]">$9.00</span>
          <span className="text-[11px] text-zinc-500 uppercase tracking-wider">/ month</span>
        </div>
        <span className="text-[9px] text-zinc-600 mt-1 block font-mono uppercase tracking-wider">Cancel with one-tap • Instant sandbox provisioning</span>
      </div>

      {/* Feature matrix */}
      <div className="p-6 space-y-5">
        <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block font-mono">Tier Permissions matrix</span>
        
        <div className="space-y-2.5 font-mono">
          {/* Free Tier */}
          <div className="flex items-start gap-3 p-3 bg-[#161619] border border-zinc-850 rounded-sm opacity-60">
            <div className="w-5 h-5 rounded-sm bg-zinc-800 border border-zinc-750 flex items-center justify-center text-[9px] font-bold text-zinc-400 mt-0.5 shrink-0">
              FREE
            </div>
            <div>
              <h4 className="text-[11px] font-bold text-zinc-300 uppercase">Subscription Ingestion</h4>
              <p className="text-[10px] text-zinc-500 mt-0.5 leading-normal">Link bank checking records, normalize merchants, and view static intervals.</p>
            </div>
          </div>

          {/* Paid Tier Highlights */}
          <div className="flex items-start gap-3 p-3 bg-[#161619] border border-zinc-850 rounded-sm">
            <div className="w-5 h-5 rounded-sm bg-[#d97706]/15 border border-[#d97706]/35 flex items-center justify-center text-[#d97706] mt-0.5 shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <div className="space-y-1">
              <h4 className="text-[11px] font-bold text-zinc-200 uppercase">Interactive Price-Hike Warnings</h4>
              <p className="text-[10px] text-zinc-500 leading-normal">Receive immediate warning logs whenever a merchant silently inflates your bills.</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-[#161619] border border-[#d97706]/30 rounded-sm">
            <div className="w-5 h-5 rounded-sm bg-[#d97706]/15 border border-[#d97706]/35 flex items-center justify-center text-[#d97706] mt-0.5 shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <div className="space-y-1">
              <h4 className="text-[11px] font-bold text-zinc-200 uppercase">Gemini AI Script Drafter</h4>
              <p className="text-[10px] text-zinc-500 leading-normal">Draft direct dispute emails or chatbot cancellation scripts tailored to your specific motive.</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-[#161619] border border-zinc-850 rounded-sm">
            <div className="w-5 h-5 rounded-sm bg-[#d97706]/15 border border-[#d97706]/35 flex items-center justify-center text-[#d97706] mt-0.5 shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <div className="space-y-1">
              <h4 className="text-[11px] font-bold text-zinc-200 uppercase">Direct Bypasses</h4>
              <p className="text-[10px] text-zinc-500 leading-normal">Access deep links, live chat support hooks, or representative phone hotlines.</p>
            </div>
          </div>
        </div>

        {/* Upgrade Call-to-Action */}
        <button
          onClick={onUpgradeComplete}
          className="w-full py-2.5 bg-[#d97706] hover:bg-amber-600 text-black rounded-sm text-xs font-bold font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>UPGRADE SANDBOX SESSION — $9.00/MO</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center justify-center gap-1 text-[9px] text-zinc-600 font-mono uppercase tracking-wider">
          <Shield className="w-3.5 h-3.5" />
          <span>Secured checkout • 14-day fully transparent refund window</span>
        </div>
      </div>
    </div>
  );
}
