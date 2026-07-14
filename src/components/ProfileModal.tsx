import React from 'react';
import { motion } from 'motion/react';
import { X, User as UserIcon, Shield, Sparkles, CheckCircle2 } from 'lucide-react';
import { User, LinkedAccount } from '../types';

interface ProfileModalProps {
  user: User;
  accounts: LinkedAccount[];
  onClose: () => void;
  onUpgradePrompt: () => void;
}

export default function ProfileModal({ user, accounts, onClose, onUpgradePrompt }: ProfileModalProps) {
  const isPro = user.subscription_tier === 'paid';

  return (
    <div className="fixed inset-0 z-50 bg-[#000000]/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        className="relative w-full max-w-md bg-[#111115] border border-zinc-800 shadow-2xl p-6 font-mono text-zinc-300"
        style={{ borderTop: '3px solid #d97706' }}
      >
        {/* Terminal Corner Accents */}
        <div className="absolute top-1 left-1 text-[8px] text-zinc-700 select-none">// PROFILE_TERM</div>
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
          title="Close profile"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Profile Header */}
        <div className="flex items-center gap-3.5 border-b border-zinc-800/80 pb-4 mt-2">
          <div className="w-10 h-10 bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[#d97706] rounded-sm shrink-0">
            <UserIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#f4f4f6]">
              {user.name || "User Account Profile"}
            </h3>
            <p className="text-[10px] text-zinc-500 font-mono">
              {user.name ? "Connected Bank Profile" : "System access configuration"}
            </p>
          </div>
        </div>

        {/* Profile Content Details */}
        <div className="py-5 space-y-4 text-xs">
          {/* Profile Name Row */}
          {user.name && (
            <div className="space-y-1">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">
                Account Holder Name
              </span>
              <div className="px-3 py-2 bg-zinc-900 border border-zinc-800 text-[#d97706] font-bold font-mono">
                {user.name}
              </div>
            </div>
          )}

          {/* Email Row */}
          <div className="space-y-1">
            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">
              Registered Email
            </span>
            <div className="px-3 py-2 bg-zinc-900 border border-zinc-800 text-zinc-200 select-all font-mono">
              {user.email}
            </div>
          </div>

          {/* Tier Row */}
          <div className="space-y-1">
            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">
              Subscription Level
            </span>
            <div className="flex items-center justify-between px-3 py-2 bg-zinc-900 border border-zinc-800 font-mono">
              <div className="flex items-center gap-1.5">
                {isPro ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-amber-500 font-bold">PRO PAID TIER</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-3.5 h-3.5 text-zinc-400" />
                    <span className="text-zinc-400">STANDARD DEMO TIER</span>
                  </>
                )}
              </div>

              {!isPro && (
                <button
                  onClick={() => {
                    onClose();
                    onUpgradePrompt();
                  }}
                  className="px-2 py-0.5 bg-[#d97706] hover:bg-amber-600 text-black text-[9px] font-bold uppercase tracking-wider rounded-sm cursor-pointer transition-colors"
                >
                  UPGRADE
                </button>
              )}
            </div>
          </div>

          {/* Linked Bank Sources */}
          <div className="space-y-2">
            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-wider block">
              Connected Bank Sources ({accounts.length})
            </span>
            {accounts.length === 0 ? (
              <div className="text-center py-4 bg-zinc-900/40 border border-dashed border-zinc-850 text-[10px] text-zinc-650 rounded-sm font-mono uppercase">
                No active source connections found
              </div>
            ) : (
              <div className="max-h-24 overflow-y-auto space-y-1.5 pr-1 font-mono">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex justify-between items-center px-2.5 py-1.5 bg-zinc-900/60 border border-zinc-850 rounded-sm text-[10px]"
                  >
                    <span className="text-zinc-300 font-bold truncate max-w-[180px]">
                      🏦 {acc.institution_name}
                    </span>
                    <span className="text-zinc-500">
                      ••••{acc.last_four}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-zinc-800/80 pt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            DISMISS
          </button>
        </div>
      </motion.div>
    </div>
  );
}
