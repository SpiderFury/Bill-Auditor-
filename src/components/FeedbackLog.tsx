import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Lock, 
  Unlock, 
  ArrowLeft, 
  Search, 
  RefreshCw, 
  Trash2, 
  Download, 
  Check, 
  AlertTriangle,
  Loader2,
  Inbox
} from 'lucide-react';
import { Feedback } from '../types';

interface FeedbackLogProps {
  onGoBack: () => void;
}

export default function FeedbackLog({ onGoBack }: FeedbackLogProps) {
  const [password, setPassword] = useState('');
  const [activePassword, setActivePassword] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passwordError, setPasswordError] = useState(false);

  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchFeedbacks = async (passToUse?: string) => {
    const pwd = passToUse !== undefined ? passToUse : activePassword;
    if (!pwd) return false;

    setLoading(true);
    try {
      const res = await fetch('/api/feedback', {
        headers: {
          'X-Admin-Password': pwd
        }
      });
      if (!res.ok) {
        throw new Error('Unauthorized');
      }
      const data = await res.json();
      if (data.success) {
        // Sort newest first
        const sorted = (data.feedback as Feedback[]).sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setFeedbacks(sorted);
        return true;
      }
    } catch (err) {
      console.error('Failed to load feedback logs:', err);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await fetchFeedbacks(password);
    if (success) {
      setActivePassword(password);
      setIsUnlocked(true);
      setPasswordError(false);
    } else {
      setPasswordError(true);
      setTimeout(() => setPasswordError(false), 2000);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this feedback log?')) return;
    
    try {
      const res = await fetch(`/api/feedback/${id}`, {
        method: 'DELETE',
        headers: {
          'X-Admin-Password': activePassword
        }
      });
      const data = await res.json();
      if (data.success) {
        setFeedbacks(prev => prev.filter(fb => fb.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete feedback:', err);
    }
  };

  const handleDownloadJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(feedbacks, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `bill_auditor_feedback_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const filteredFeedbacks = feedbacks.filter(fb => {
    const query = searchQuery.toLowerCase();
    return (
      fb.confusing.toLowerCase().includes(query) ||
      fb.like.toLowerCase().includes(query) ||
      fb.userEmail?.toLowerCase().includes(query)
    );
  });

  if (!isUnlocked) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 font-sans">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 text-center space-y-6"
        >
          <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-5 h-5" />
          </div>

          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Secure Feedback Console
            </h3>
            <p className="text-[10px] text-slate-400 max-w-[280px] mx-auto leading-relaxed">
              Administrative data access. Enter the security passphrase to inspect sandbox session feedback.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div className="text-left space-y-1">
              <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                Admin Security Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Passphrase (try admin123)"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-400 focus:bg-white transition-all shadow-inner"
              />
            </div>

            {passwordError && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-rose-50 border border-rose-200 text-rose-600 p-2.5 rounded-xl text-[10px] flex items-center justify-center gap-1.5 font-bold"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                INVALID SECURITY KEY
              </motion.div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onGoBack}
                className="flex-1 py-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Go Back
              </button>
              <button
                type="submit"
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-md shadow-emerald-600/10"
              >
                Unlock Logs
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto py-6 px-4 space-y-6 font-sans text-left text-slate-600">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <button
            onClick={onGoBack}
            className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Exit Terminal
          </button>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-800 tracking-tight">
              Administrative Feedback Logs
            </h1>
            <span className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 rounded-full font-bold uppercase">
              {feedbacks.length} Submissions
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchFeedbacks()}
            disabled={loading}
            className="p-2 bg-white border border-slate-200 hover:border-emerald-400 hover:text-emerald-600 text-slate-500 rounded-xl transition-all cursor-pointer shadow-sm"
            title="Refresh logs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleDownloadJSON}
            disabled={feedbacks.length === 0}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:border-emerald-400 text-slate-600 hover:text-emerald-600 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Download JSON
          </button>
        </div>
      </div>

      {/* Analytics widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
            Feedback Submissions
          </span>
          <div className="text-2xl font-black text-slate-800 font-mono">
            {feedbacks.length}
          </div>
          <div className="text-[9px] text-slate-400">Total persistent entries recorded</div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
            Confusion Submissions
          </span>
          <div className="text-2xl font-black text-slate-800 font-mono">
            {feedbacks.filter(f => f.confusing.trim().length > 0).length}
          </div>
          <div className="text-[9px] text-slate-400">Entries raising questions or pain points</div>
        </div>

        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
            Praise Submissions
          </span>
          <div className="text-2xl font-black text-slate-800 font-mono">
            {feedbacks.filter(f => f.like.trim().length > 0).length}
          </div>
          <div className="text-[9px] text-slate-400">Entries highlighting liked features</div>
        </div>
      </div>

      {/* Filter and Table Control */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-150 flex items-center gap-2.5 bg-slate-50/50">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search feedback content or submitter emails..."
            className="flex-1 bg-transparent border-none text-xs text-slate-800 focus:outline-none placeholder:text-slate-450"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-[10px] text-slate-400 hover:text-slate-600 uppercase font-bold cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-20 text-center space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mx-auto" />
            <p className="text-xs text-slate-400">Decrypting secure entry stack...</p>
          </div>
        ) : filteredFeedbacks.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Inbox className="w-10 h-10 text-slate-300 mx-auto stroke-[1.5]" />
            <div className="space-y-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">No logs found</h4>
              <p className="text-[10px] text-slate-400 max-w-xs mx-auto">
                {searchQuery ? "No entries match your search criteria. Try a different filter query." : "No feedback submissions have been stored yet in data_store.json."}
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-150 bg-slate-50 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="p-4 w-[25%]">Submitter Email</th>
                  <th className="p-4 w-[35%]">What's Confusing?</th>
                  <th className="p-4 w-[30%]">What they like?</th>
                  <th className="p-4 w-[10%] text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150">
                {filteredFeedbacks.map((fb) => (
                  <tr key={fb.id} className="hover:bg-slate-50/50 transition-colors">
                    {/* User Info & Time */}
                    <td className="p-4 align-top space-y-1">
                      <div className="text-xs font-bold text-slate-700 break-all">{fb.userEmail}</div>
                      <div className="text-[8px] font-mono text-slate-400 uppercase">
                        {new Date(fb.timestamp).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </div>
                    </td>

                    {/* What's Confusing */}
                    <td className="p-4 align-top">
                      {fb.confusing ? (
                        <p className="text-xs text-slate-600 leading-relaxed font-sans whitespace-pre-wrap bg-rose-50/20 border border-rose-100/30 p-2.5 rounded-xl">
                          {fb.confusing}
                        </p>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic font-sans">—</span>
                      )}
                    </td>

                    {/* What they like */}
                    <td className="p-4 align-top">
                      {fb.like ? (
                        <p className="text-xs text-slate-600 leading-relaxed font-sans whitespace-pre-wrap bg-emerald-50/10 border border-emerald-100/20 p-2.5 rounded-xl">
                          {fb.like}
                        </p>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic font-sans">—</span>
                      )}
                    </td>

                    {/* Delete and Row controls */}
                    <td className="p-4 align-top text-right">
                      <button
                        onClick={() => handleDelete(fb.id)}
                        className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-transparent hover:border-rose-200 rounded-lg transition-colors cursor-pointer inline-block"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
