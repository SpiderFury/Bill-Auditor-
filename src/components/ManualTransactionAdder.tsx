import React, { useState } from 'react';
import { Plus, HelpCircle, Loader2, Calendar, CheckCircle } from 'lucide-react';
import { useCustomAlert } from '../context/CustomAlertContext';

interface ManualTransactionAdderProps {
  userId: string;
  onTransactionAdded: (subCount: number) => void;
}

export default function ManualTransactionAdder({ userId, onTransactionAdded }: ManualTransactionAdderProps) {
  const { showAlert } = useCustomAlert();
  const [merchant, setMerchant] = useState('OPENAI *CHATGPT PLUS');
  const [amount, setAmount] = useState('20.00');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState('ai_tools');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      const res = await fetch('/api/transactions/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          merchant_raw: merchant,
          amount,
          date,
          category
        })
      });
      const data = await res.json();
      
      if (data.success) {
        setSuccess(true);
        onTransactionAdded(data.detectedCount);
        // Reset some inputs but keep user's flow
        setAmount('');
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (err) {
      console.error(err);
      showAlert("Failed to inject manual sandbox transaction.", { type: 'error', title: 'SANDBOX ERROR' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#121214] border border-zinc-800 p-5 rounded-sm font-sans space-y-3">
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-bold uppercase tracking-widest text-zinc-300 font-mono">Subscriptions Sandbox Console</span>
      </div>
      <p className="text-[10px] text-zinc-500 font-mono leading-relaxed">
        Test our rules-based clustering engine. Input raw descriptions with chronological intervals to see how they normalization-resolve.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
              Raw Merchant Name
            </label>
            <input
              type="text"
              required
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder="e.g. NETFLIX.COM"
              className="w-full px-3 py-1.5 bg-[#161619] border border-zinc-800 rounded-sm text-xs font-mono text-zinc-200 focus:outline-none focus:border-zinc-650"
            />
          </div>

          <div>
            <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-1.5 bg-[#161619] border border-zinc-800 rounded-sm text-xs font-mono text-zinc-300 focus:outline-none focus:border-zinc-650 cursor-pointer"
            >
              <option value="ai_tools">AI Tools</option>
              <option value="streaming">Streaming Media</option>
              <option value="fitness">Fitness & Gym</option>
              <option value="utilities">Utilities & Tech</option>
              <option value="other">Other / General</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
              Transaction Date
            </label>
            <div className="relative">
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-1.5 bg-[#161619] border border-zinc-800 rounded-sm text-xs font-mono text-zinc-200 focus:outline-none focus:border-zinc-650"
              />
            </div>
          </div>

          <div>
            <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
              Amount ($)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="20.00"
                className="w-full px-3 py-1.5 bg-[#161619] border border-zinc-800 rounded-sm text-xs font-mono text-zinc-200 focus:outline-none focus:border-zinc-650 font-mono"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 bg-[#d97706] hover:bg-amber-600 disabled:bg-zinc-800 text-black rounded-sm text-xs font-bold font-mono uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>SCANNING SUBSCRIPTION MEMORY...</span>
            </>
          ) : success ? (
            <>
              <CheckCircle className="w-3.5 h-3.5 text-black" />
              <span>TRANSACTION COMMITTED</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>COMMIT TRANSACTION</span>
            </>
          )}
        </button>

        <div className="bg-[#161619] p-3 rounded-sm text-[9px] text-zinc-500 leading-normal flex items-start gap-1.5 border border-zinc-850 font-mono">
          <HelpCircle className="w-3.5 h-3.5 text-zinc-600 shrink-0 mt-0.5" />
          <span>Simulation Tip: To trigger a recurring subscription normalize, enter at least 2 charges with identical names spaced ~30 days apart. Make the second charge higher to simulate an active price-hike event!</span>
        </div>
      </form>
    </div>
  );
}
