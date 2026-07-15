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
    <div className="bg-white rounded-2xl border border-slate-200 p-5 font-sans space-y-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-sans">Price Alerts</span>
          <span className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 px-1.5 py-0.5 rounded-md font-sans font-bold">
            {unreadCount} NEW
          </span>
        </div>

        {alerts.length > 0 && (
          <button
            onClick={onClearAll}
            className="text-[10px] font-sans uppercase text-slate-400 hover:text-emerald-600 flex items-center gap-1 cursor-pointer transition-colors font-bold"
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
            className="text-center py-8 border border-dashed border-slate-200 rounded-2xl bg-slate-50 p-4 font-sans text-slate-400 shadow-inner"
          >
            <Inbox className="w-5 h-5 text-slate-300 mx-auto mb-2" />
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-sans">All streams verified</h4>
            <p className="text-[10px] text-slate-400 mt-1 max-w-[220px] mx-auto leading-relaxed">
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
                className={`relative pl-5 pb-5 border-l border-slate-200 last:border-transparent last:pb-0 text-left ${
                  alert.read ? 'opacity-50' : ''
                }`}
              >
                {/* Timeline node */}
                <div 
                  className={`absolute left-[-4.5px] top-1.5 w-2 h-2 rounded-full border ${
                    alert.read 
                      ? 'bg-slate-200 border-slate-300' 
                      : alert.type === 'price_increase'
                      ? 'bg-rose-500 border-rose-500 animate-pulse'
                      : alert.type === 'price_decrease'
                      ? 'bg-emerald-500 border-emerald-500 animate-pulse'
                      : 'bg-emerald-500 border-emerald-500 animate-pulse'
                  }`} 
                />

                {/* Content Panel */}
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold font-sans ${
                        alert.read 
                          ? 'text-slate-400' 
                          : alert.type === 'price_increase'
                          ? 'text-rose-600'
                          : alert.type === 'price_decrease'
                          ? 'text-emerald-600'
                          : 'text-slate-700'
                      }`}>
                        {alert.title}
                      </span>
                      {!alert.read && (
                        <span className={`text-[8px] font-sans font-bold px-2 py-0.5 rounded-full uppercase border ${
                          alert.type === 'price_increase'
                            ? 'bg-rose-50 border-rose-200 text-rose-600'
                            : alert.type === 'price_decrease'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        }`}>
                          {alert.type === 'price_increase'
                            ? 'HIKE'
                            : alert.type === 'price_decrease'
                            ? 'DECREASE'
                            : 'NEW'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-sans leading-relaxed mt-0.5">
                      {alert.message}
                    </p>
                    
                    {alert.meta?.subscription_id && (
                      <button
                        onClick={() => onSelectSubscription(alert.meta!.subscription_id!)}
                        className="text-[10px] font-sans font-semibold text-emerald-600 hover:underline mt-1.5 block cursor-pointer"
                      >
                        AUDIT DISPUTE FILE →
                      </button>
                    )}
                  </div>

                  {/* Mark as read text link */}
                  {!alert.read && (
                    <button
                      onClick={() => onMarkRead(alert.id)}
                      className="px-2 py-1 bg-white border border-slate-200 hover:border-emerald-400 text-slate-500 hover:text-emerald-600 text-[8px] font-sans font-bold uppercase rounded-lg transition-colors cursor-pointer shrink-0 mt-0.5 shadow-sm"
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
