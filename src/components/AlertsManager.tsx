import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, Check, Inbox } from 'lucide-react';
import { AlertNotification } from '../types';

interface AlertsManagerProps {
  alerts: AlertNotification[];
  onMarkRead: (alertId: string) => void;
  onClearAll: () => void;
  onSelectSubscription: (subId: string) => void;
}

export default function AlertsManager({
  alerts,
  onMarkRead,
  onClearAll,
  onSelectSubscription
}: AlertsManagerProps) {
  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <div className="bg-[#121214] rounded-sm border border-zinc-800 p-5 font-sans space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-widest text-zinc-300 font-mono">Audit Trails & Logs</span>
          <span className="text-[10px] bg-zinc-800 border border-zinc-700 text-zinc-400 px-1.5 py-0.5 rounded-sm font-mono font-bold">
            {unreadCount} NEW
          </span>
        </div>

        {alerts.length > 0 && (
          <button
            onClick={onClearAll}
            className="text-[10px] font-mono uppercase text-zinc-500 hover:text-[#d97706] flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3 h-3" />
            CLEAR ALL
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {alerts.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-8 border border-dashed border-zinc-800 rounded-sm bg-[#161619] p-4 font-mono text-zinc-500"
          >
            <Inbox className="w-5 h-5 text-zinc-600 mx-auto mb-2" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">All streams verified</h4>
            <p className="text-[10px] text-zinc-600 mt-1 max-w-[220px] mx-auto leading-relaxed">
              Price hikes, renewals, and newly-detected AI software redundancy events will be logged here.
            </p>
          </motion.div>
        ) : (
          <motion.div key="list" className="relative pl-1.5 space-y-0">
            {alerts.map((alert, idx) => (
              <motion.div
                key={alert.id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className={`relative pl-5 pb-5 border-l border-zinc-800 last:border-transparent last:pb-0 text-left ${
                  alert.read ? 'opacity-50' : ''
                }`}
              >
                {/* Timeline node */}
                <div 
                  className={`absolute left-[-4.5px] top-1.5 w-2 h-2 rounded-full border ${
                    alert.read 
                      ? 'bg-[#0e0e10] border-zinc-700' 
                      : alert.type === 'price_increase'
                      ? 'bg-red-500 border-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)] animate-pulse'
                      : alert.type === 'price_decrease'
                      ? 'bg-emerald-500 border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)] animate-pulse'
                      : 'bg-[#d97706] border-[#d97706] shadow-[0_0_8px_rgba(217,119,6,0.4)] animate-pulse'
                  }`} 
                />

                {/* Content Panel */}
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold font-sans ${
                        alert.read 
                          ? 'text-zinc-400' 
                          : alert.type === 'price_increase'
                          ? 'text-red-400'
                          : alert.type === 'price_decrease'
                          ? 'text-emerald-400'
                          : 'text-zinc-200'
                      }`}>
                        {alert.title}
                      </span>
                      {!alert.read && (
                        <span className={`text-[8px] font-mono font-bold px-1 rounded-sm uppercase border ${
                          alert.type === 'price_increase'
                            ? 'bg-red-950/20 border-red-500/30 text-red-400'
                            : alert.type === 'price_decrease'
                            ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400'
                            : 'bg-[#d97706]/10 border-[#d97706]/30 text-[#d97706]'
                        }`}>
                          {alert.type === 'price_increase'
                            ? 'HIKE'
                            : alert.type === 'price_decrease'
                            ? 'DECREASE'
                            : 'NEW'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-zinc-400 font-mono leading-relaxed mt-0.5">
                      {alert.message}
                    </p>
                    
                    {alert.meta?.subscription_id && (
                      <button
                        onClick={() => onSelectSubscription(alert.meta!.subscription_id!)}
                        className="text-[10px] font-mono text-[#d97706] hover:underline mt-1.5 block cursor-pointer"
                      >
                        AUDIT DISPUTE FILE →
                      </button>
                    )}
                  </div>

                  {/* Mark as read text link */}
                  {!alert.read && (
                    <button
                      onClick={() => onMarkRead(alert.id)}
                      className="px-1.5 py-0.5 bg-zinc-900 border border-zinc-800 hover:border-[#d97706] text-zinc-500 hover:text-[#d97706] text-[8px] font-mono font-bold uppercase rounded-sm transition-colors cursor-pointer shrink-0 mt-0.5"
                      title="Commit log as read"
                    >
                      RESOLVE
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
