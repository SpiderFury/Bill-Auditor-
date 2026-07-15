import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, Loader2, CheckCircle } from 'lucide-react';

interface FeedbackButtonProps {
  userEmail?: string;
}

export default function FeedbackButton({ userEmail }: FeedbackButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [confusing, setConfusing] = useState('');
  const [like, setLike] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confusing.trim() && !like.trim()) return;

    setLoading(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          confusing: confusing.trim(),
          like: like.trim(),
          userEmail: userEmail || 'Anonymous',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccess(true);
        setConfusing('');
        setLike('');
        setTimeout(() => {
          setSuccess(false);
          setIsOpen(false);
        }, 2200);
      }
    } catch (err) {
      console.error('Error submitting feedback:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="feedback-widget-root" className="fixed bottom-6 right-6 z-40 font-sans">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="feedback-modal-box"
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 250 }}
            className="absolute bottom-16 right-0 w-[320px] bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden text-slate-700"
          >
            {/* Header */}
            <div className="bg-slate-50 border-b border-slate-150 px-4 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-base">💬</span>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Share Your Thoughts
                </span>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-200/60 rounded-lg cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Content Form */}
            <div className="p-4">
              {success ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="py-8 text-center space-y-2.5"
                >
                  <CheckCircle className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h4 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                    Feedback Received!
                  </h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed max-w-[220px] mx-auto">
                    Thank you for helping us improve the Sandbox Auditor experience. Your session metrics are secure.
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                      What's confusing?
                    </label>
                    <textarea
                      value={confusing}
                      onChange={(e) => setConfusing(e.target.value)}
                      placeholder="e.g. Setting sandbox user link rules, or locating specific audit files..."
                      rows={2}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-700 focus:outline-none focus:border-emerald-400 focus:bg-white shadow-inner resize-none transition-all placeholder:text-slate-350"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                      What do you like?
                    </label>
                    <textarea
                      value={like}
                      onChange={(e) => setLike(e.target.value)}
                      placeholder="e.g. Real-time Gemini drafting, subscription cadence detection engine..."
                      rows={2}
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-700 focus:outline-none focus:border-emerald-400 focus:bg-white shadow-inner resize-none transition-all placeholder:text-slate-350"
                    />
                  </div>

                  {userEmail && (
                    <div className="text-[9px] text-slate-400 text-right bg-slate-50 px-2 py-1 rounded-md border border-slate-150 inline-block float-right">
                      Submitting as: <span className="font-semibold text-slate-600">{userEmail}</span>
                    </div>
                  )}
                  <div className="clear-both" />

                  <button
                    type="submit"
                    disabled={loading || (!confusing.trim() && !like.trim())}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-xl text-xs font-bold font-sans uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/10"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Submitting...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3 h-3" />
                        <span>Submit Feedback</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* Footer admin indicator */}
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-150 text-[8px] text-slate-400 text-center font-mono">
              Admin access: <span className="font-bold">/feedback-log</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Button */}
      <motion.button
        id="feedback-floating-trigger"
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="w-12 h-12 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-emerald-600/20 cursor-pointer transition-colors relative"
        title="Send Feedback"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <MessageSquare className="w-5 h-5 stroke-[2.5]" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
