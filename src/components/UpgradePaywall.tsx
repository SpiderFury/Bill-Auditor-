import React from 'react';
import { Check, Shield, ArrowRight, X } from 'lucide-react';

interface UpgradePaywallProps {
  onUpgradeComplete: () => void;
  onClose?: () => void;
}

export default function UpgradePaywall({ onUpgradeComplete, onClose }: UpgradePaywallProps) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden max-w-md w-full font-sans text-left relative text-slate-750 shadow-xl">
      {onClose && (
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 w-7 h-7 bg-white border border-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center rounded-lg transition-colors cursor-pointer z-10 shadow-sm"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Hero Banner Header */}
      <div className="bg-slate-50 p-6 border-b border-slate-200 text-center rounded-t-2xl">
        <div className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[9px] font-bold text-emerald-700 uppercase tracking-wider mb-3 font-sans">
          FLAT SUBSCRIPTION RATE
        </div>
        
        <h3 className="text-base font-bold uppercase tracking-wide text-slate-850 font-sans">Upgrade to Subscription Pro</h3>
        <p className="text-[11px] text-slate-400 mt-1 max-w-[280px] mx-auto leading-relaxed font-sans">
          Activate instant server-side price hike notifications, retention bypass guides, and unlimited Gemini dispute scripting drafts.
        </p>

        {/* Pricing tag */}
        <div className="mt-5 flex items-baseline justify-center gap-1 font-sans">
          <span className="text-3xl font-bold text-slate-800">$9.00</span>
          <span className="text-[11px] text-slate-400 uppercase tracking-wider">/ month</span>
        </div>
        <span className="text-[9px] text-slate-400 mt-1 block font-sans uppercase tracking-wider">Cancel with one-tap • Instant sandbox provisioning</span>
      </div>

      {/* Feature matrix */}
      <div className="p-6 space-y-5">
        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">Tier Permissions matrix</span>
        
        <div className="space-y-2.5 font-sans">
          {/* Free Tier */}
          <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-150 rounded-xl opacity-60">
            <div className="w-5 h-5 rounded-lg bg-slate-200 border border-slate-300 flex items-center justify-center text-[9px] font-bold text-slate-500 mt-0.5 shrink-0">
              FREE
            </div>
            <div>
              <h4 className="text-[11px] font-bold text-slate-600 uppercase">Subscription Ingestion</h4>
              <p className="text-[10px] text-slate-400 mt-0.5 leading-normal">Link bank checking records, normalize merchants, and view static intervals.</p>
            </div>
          </div>

          {/* Paid Tier Highlights */}
          <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-150 rounded-xl">
            <div className="w-5 h-5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mt-0.5 shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <div className="space-y-1">
              <h4 className="text-[11px] font-bold text-slate-700 uppercase">Interactive Price-Hike Warnings</h4>
              <p className="text-[10px] text-slate-400 leading-normal">Receive immediate warning logs whenever a merchant silently inflates your bills.</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-slate-50 border border-emerald-200 rounded-xl">
            <div className="w-5 h-5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mt-0.5 shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <div className="space-y-1">
              <h4 className="text-[11px] font-bold text-slate-700 uppercase">Gemini AI Script Drafter</h4>
              <p className="text-[10px] text-slate-400 leading-normal">Draft direct dispute emails or chatbot cancellation scripts tailored to your specific motive.</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-slate-50 border border-slate-150 rounded-xl bg-slate-100/30">
            <div className="w-5 h-5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mt-0.5 shrink-0">
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <div className="space-y-1">
              <h4 className="text-[11px] font-bold text-slate-700 uppercase">Direct Bypasses</h4>
              <p className="text-[10px] text-slate-400 leading-normal">Access deep links, live chat support hooks, or representative phone hotlines.</p>
            </div>
          </div>
        </div>

        {/* Upgrade Call-to-Action */}
        <button
          onClick={onUpgradeComplete}
          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold font-sans uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/15"
        >
          <span>UPGRADE SANDBOX SESSION — $9.00/MO</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-center justify-center gap-1 text-[9px] text-slate-400 font-sans uppercase tracking-wider">
          <Shield className="w-3.5 h-3.5" />
          <span>Secured checkout • 14-day fully transparent refund window</span>
        </div>
      </div>
    </div>
  );
}
