import React from 'react';
import { motion } from 'motion/react';
import { X, User as UserIcon, Shield, Sparkles } from 'lucide-react';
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
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        className="relative w-full max-w-md bg-white border border-slate-200 shadow-2xl p-6 font-sans text-slate-600 rounded-2xl"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          title="Close profile"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Profile Header */}
        <div className="flex items-center gap-3.5 border-b border-slate-150 pb-4 mt-2">
          <div className="w-10 h-10 bg-slate-50 border border-slate-200 flex items-center justify-center text-emerald-600 rounded-xl shrink-0 shadow-sm">
            <UserIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-800">
              {user.name || "User Account Profile"}
            </h3>
            <p className="text-[10px] text-slate-400 font-sans">
              {user.name ? "Connected Bank Profile" : "System access configuration"}
            </p>
          </div>
        </div>

        {/* Profile Content Details */}
        <div className="py-5 space-y-4 text-xs">
          {/* Profile Name Row */}
          {user.name && (
            <div className="space-y-1">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                Account Holder Name
              </span>
              <div className="px-3 py-2 bg-slate-50 border border-slate-200 text-emerald-600 font-bold font-sans rounded-xl shadow-inner">
                {user.name}
              </div>
            </div>
          )}

          {/* Email Row */}
          <div className="space-y-1">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
              Registered Email
            </span>
            <div className="px-3 py-2 bg-slate-50 border border-slate-200 text-slate-700 select-all font-sans rounded-xl shadow-inner">
              {user.email}
            </div>
          </div>

          {/* Tier Row */}
          <div className="space-y-1">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
              Subscription Level
            </span>
            <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border border-slate-200 font-sans rounded-xl shadow-inner">
              <div className="flex items-center gap-1.5">
                {isPro ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600 font-bold">PRO PAID TIER</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-slate-400">STANDARD DEMO TIER</span>
                  </>
                )}
              </div>

              {!isPro && (
                <button
                  onClick={() => {
                    onClose();
                    onUpgradePrompt();
                  }}
                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-bold uppercase tracking-wider rounded-lg cursor-pointer transition-colors shadow-sm"
                >
                  UPGRADE
                </button>
              )}
            </div>
          </div>

          {/* Linked Bank Sources */}
          <div className="space-y-2">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block font-sans">
              Connected Bank Sources ({accounts.length})
            </span>
            {accounts.length === 0 ? (
              <div className="text-center py-4 bg-slate-50/50 border border-dashed border-slate-200 text-[10px] text-slate-400 rounded-xl font-sans uppercase">
                No active source connections found
              </div>
            ) : (
              <div className="max-h-24 overflow-y-auto space-y-1.5 pr-1 font-sans">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex justify-between items-center px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[10px]"
                  >
                    <span className="text-slate-700 font-semibold truncate max-w-[180px]">
                      🏦 {acc.institution_name}
                    </span>
                    <span className="text-slate-400">
                      ••••{acc.last_four}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-100 pt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-700 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer rounded-xl shadow-sm"
          >
            DISMISS
          </button>
        </div>
      </motion.div>
    </div>
  );
}
