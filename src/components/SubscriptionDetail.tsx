import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trash2, 
  ExternalLink, 
  Phone, 
  Copy, 
  Check, 
  AlertTriangle, 
  HelpCircle, 
  CheckCircle, 
  MessageSquare, 
  Loader2,
  X
} from 'lucide-react';
import { DetectedSubscription, CancellationGuide } from '../types';
import { useCustomAlert } from '../context/CustomAlertContext';
import PriceHistoryChart from './PriceHistoryChart';

interface SubscriptionDetailProps {
  subscription: DetectedSubscription;
  userId: string;
  userEmail: string;
  isPaidTier: boolean;
  onStatusUpdate: (subId: string, status: 'active' | 'flagged_unused' | 'cancelled' | 'ignored') => void;
  onClose?: () => void;
  onUpgradePrompt?: () => void;
  onNegotiationLogged?: () => void;
}

const CANCEL_REASONS = [
  "Trimming overall monthly software budget",
  "Overlapping features with other active AI tools",
  "Subscription price went up recently",
  "Rarely utilizing the tool or premium benefits",
  "Temporary project completed"
];

const UTILITY_REASONS = [
  "Rate increase / price hike is too high",
  "Looking for CARE / FERA or low-income rate relief",
  "Seeking budget billing or payment plan options",
  "Usage hasn't changed but the bill keeps increasing",
  "Comparing with alternative green energy / municipal rates"
];

const TRANSACTIONAL_REASONS = [
  "Curbing discretionary lifestyle and food spending",
  "Reducing grocery/retail expenses for budgeting",
  "Cooking or eating at home more frequently",
  "Switching to lower-cost local alternatives",
  "Temporary or one-time expense"
];

export default function SubscriptionDetail({
  subscription,
  userId,
  userEmail,
  isPaidTier,
  onStatusUpdate,
  onClose,
  onUpgradePrompt,
  onNegotiationLogged
}: SubscriptionDetailProps) {
  const { showAlert } = useCustomAlert();
  const isUtility = subscription.category === 'utilities';
  const isTransactional = ["mcdonald", "starbucks", "kfc", "sweetgreen", "blue bottle", "cafe", "restaurant", "food", "dining", "coffee", "target", "costco", "walmart", "grocery", "safeway", "supermarket", "retail", "shop", "boutique", "market", "uber", "lyft", "airline", "airways", "flight", "hotel", "motel", "travel", "transit", "taxi"].some(keyword => subscription.merchant_normalized.toLowerCase().includes(keyword));
  const reasonsList = isUtility ? UTILITY_REASONS : (isTransactional ? TRANSACTIONAL_REASONS : CANCEL_REASONS);

  const [guide, setGuide] = useState<CancellationGuide | null>(null);
  const [loadingGuide, setLoadingGuide] = useState(false);
  const [selectedReason, setSelectedReason] = useState(reasonsList[0]);
  
  // Gemini AI Script generator state
  const [loadingScript, setLoadingScript] = useState(false);
  const [generatedScript, setGeneratedScript] = useState<string>('');
  const [negotiationTips, setNegotiationTips] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  // Negotiation Form state
  const [showLogForm, setShowLogForm] = useState(false);
  const [didCall, setDidCall] = useState(true);
  const [negotiationOutcome, setNegotiationOutcome] = useState<'Saved money' | 'No change' | 'Cancelled' | 'Still pending'>('Saved money');
  const [newAmount, setNewAmount] = useState('');
  const [submittingOutcome, setSubmittingOutcome] = useState(false);

  // Fetch standard cancellation guides
  React.useEffect(() => {
    async function fetchGuide() {
      setLoadingGuide(true);
      try {
        const res = await fetch(`/api/subscriptions/${subscription.id}/cancel-guide?merchant=${encodeURIComponent(subscription.merchant_normalized)}`);
        const data = await res.json();
        if (data.guide) {
          setGuide(data.guide);
        }
      } catch (err) {
        console.error("Error loading cancellation guide:", err);
      } finally {
        setLoadingGuide(false);
      }
    }
    fetchGuide();
    // Clear script state on subscription change
    setGeneratedScript('');
    setNegotiationTips([]);
    setSelectedReason(subscription.category === 'utilities' ? UTILITY_REASONS[0] : (isTransactional ? TRANSACTIONAL_REASONS[0] : CANCEL_REASONS[0]));
    setShowLogForm(false);
    setNewAmount('');
    setDidCall(true);
    setNegotiationOutcome('Saved money');
  }, [subscription]);

  // Copy helper
  const handleCopy = () => {
    navigator.clipboard.writeText(generatedScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Generate Gemini script
  const handleGenerateScript = async () => {
    setLoadingScript(true);
    try {
      const res = await fetch('/api/gemini/cancel-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchant: subscription.merchant_normalized,
          reason: selectedReason,
          billingAmount: subscription.amount,
          userEmail: userEmail,
          category: subscription.category
        })
      });
      const data = await res.json();
      if (data.script) {
        setGeneratedScript(data.script);
        setNegotiationTips(data.tips || []);
      }
    } catch (err) {
      console.error(err);
      showAlert("AI failed to draft cancellation script. Check key.", { type: 'error', title: 'AI GENERATION ERROR' });
    } finally {
      setLoadingScript(false);
    }
  };

  const handleSubmitOutcome = async () => {
    if (negotiationOutcome === 'Saved money') {
      const amt = parseFloat(newAmount);
      if (isNaN(amt) || amt < 0) {
        showAlert("Please enter a valid positive savings amount", { type: 'error', title: 'INVALID INPUT' });
        return;
      }
      if (amt >= subscription.amount) {
        showAlert("New amount must be less than current billing amount", { type: 'error', title: 'INVALID INPUT' });
        return;
      }
    }

    setSubmittingOutcome(true);
    try {
      const res = await fetch('/api/negotiations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          subscriptionId: subscription.id,
          merchant: subscription.merchant_normalized,
          didCall,
          outcome: negotiationOutcome,
          originalAmount: subscription.amount,
          newAmount: negotiationOutcome === 'Saved money' ? parseFloat(newAmount) : undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        showAlert(
          negotiationOutcome === 'Saved money' 
            ? `Successfully updated monthly rate! Saved $${(subscription.amount - parseFloat(newAmount)).toFixed(2)}/mo!` 
            : `Outcome logged successfully!`, 
          { type: 'success', title: 'NEGOTIATION LOGGED' }
        );
        setShowLogForm(false);
        setNewAmount('');
        if (negotiationOutcome === 'Cancelled') {
          onStatusUpdate(subscription.id, 'cancelled');
        }
        if (onNegotiationLogged) {
          onNegotiationLogged();
        }
      } else {
        showAlert(data.error || "Failed to log outcome", { type: 'error', title: 'LOGGING ERROR' });
      }
    } catch (err) {
      console.error(err);
      showAlert("An unexpected error occurred while logging", { type: 'error', title: 'LOGGING ERROR' });
    } finally {
      setSubmittingOutcome(false);
    }
  };

  const getStatusButtonClass = (btnStatus: string, activeStatus: string) => {
    if (activeStatus === btnStatus) {
      switch (btnStatus) {
        case 'active': return 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm';
        case 'flagged_unused': return 'bg-amber-50 border-amber-200 text-amber-700 shadow-sm';
        case 'cancelled': return 'bg-slate-100 border-slate-200 text-slate-400 line-through';
        default: return 'bg-slate-100 border-slate-200 text-slate-500';
      }
    }
    return 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 shadow-sm';
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden font-sans flex flex-col h-full max-h-[85vh] md:max-h-none shadow-md">
      {/* Detail Header Panel */}
      <div className="bg-slate-50 p-5 border-b border-slate-200 relative shrink-0">
        <div className="absolute top-4 right-4">
          {onClose && (
            <button 
              onClick={onClose}
              className="w-7 h-7 bg-white border border-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center rounded-lg transition-colors cursor-pointer shadow-sm"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-xs font-sans font-bold text-slate-500 shadow-sm">
            {subscription.category === 'ai_tools' ? 'AI' : 'SaaS'}
          </div>
          <div>
            <span className="text-[9px] uppercase font-bold text-emerald-600 font-sans tracking-wider">Audit Investigation</span>
            <h3 className="text-sm font-bold text-slate-800 font-sans tracking-tight">{subscription.merchant_normalized}</h3>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-slate-200">
          <div>
            <span className="text-[9px] text-slate-400 block font-sans uppercase tracking-wider">Active Rate</span>
            <span className="text-sm font-bold font-sans text-slate-800 mt-0.5 block">${subscription.amount.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-[9px] text-slate-400 block font-sans uppercase tracking-wider">Interval</span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600 mt-1 block font-sans">{subscription.cadence}</span>
          </div>
          <div>
            <span className="text-[9px] text-slate-400 block font-sans uppercase tracking-wider">Next Ingress</span>
            <span className="text-xs font-bold text-emerald-600 mt-1 block font-sans uppercase">
              {new Date(subscription.next_expected_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).toUpperCase()}
            </span>
          </div>
        </div>
      </div>

      {/* Scrollable Core Body Content */}
      <div className="p-5 overflow-y-auto space-y-6 flex-1 no-scrollbar">
        
        {/* 1. Price History Segment */}
        <div>
          <PriceHistoryChart history={subscription.price_history} merchant={subscription.merchant_normalized} />
        </div>

        {/* 2. Tracker Status Segment */}
        <div className="space-y-2.5">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-sans">Verify Audit Status</span>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'active', label: 'Still Using', icon: <CheckCircle className="w-3.5 h-3.5" /> },
              { id: 'flagged_unused', label: 'Forgot / Unused', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
              { id: 'cancelled', label: 'Cancelled', icon: <X className="w-3.5 h-3.5" /> },
              { id: 'ignored', label: 'Ignore Item', icon: <HelpCircle className="w-3.5 h-3.5" /> },
            ].map((st) => (
              <button
                key={st.id}
                onClick={() => onStatusUpdate(subscription.id, st.id as any)}
                className={`flex items-center justify-center gap-1.5 px-2 py-2 border text-[10px] font-sans font-bold uppercase rounded-xl cursor-pointer transition-all ${getStatusButtonClass(st.id, subscription.user_status)}`}
              >
                {st.icon}
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3. One-Tap Cancel Assist Segment */}
        {subscription.user_status !== 'ignored' ? (
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3 shadow-sm">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-sans uppercase tracking-wider">
                <Trash2 className="w-3.5 h-3.5 text-emerald-600" />
                {isUtility ? 'Bill Dispute Assist' : (isTransactional ? 'Budget Optimization Assist' : 'Cancellation Assist')}
              </span>
              <div className="flex items-center gap-2">
                {guide && guide.difficulty && (
                  <span className={`text-[8px] font-bold font-sans px-2.5 py-0.5 border rounded-full tracking-wide uppercase ${
                    guide.difficulty.toLowerCase().includes('easy') 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-250'
                      : guide.difficulty.toLowerCase().includes('call')
                      ? 'bg-amber-50 text-amber-700 border-amber-250'
                      : guide.difficulty.toLowerCase().includes('visit')
                      ? 'bg-sky-50 text-sky-700 border-sky-250'
                      : 'bg-rose-50 text-rose-700 border-rose-250'
                  }`}>
                    {guide.difficulty}
                  </span>
                )}
                {loadingGuide && <Loader2 className="w-3 h-3 text-slate-400 animate-spin" />}
              </div>
            </div>

            {guide ? (
              <div className="space-y-3">
                {/* Verification Status Label */}
                {guide.is_verified ? (
                  <div className="text-[9px] font-sans text-emerald-700 font-bold bg-emerald-50 border border-emerald-250 px-2 py-1 rounded-lg flex items-center gap-1">
                    <span>✓</span> {isUtility ? 'Verified Utility Steps' : (isTransactional ? 'Verified Budget Steps' : 'Verified Merchant Steps')}
                  </div>
                ) : (
                  <div className="bg-amber-50 border border-amber-250 rounded-xl p-2.5 text-[10px] text-amber-800 font-sans leading-normal flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      {isUtility 
                        ? "We don't have verified rate negotiation steps for this utility yet — here's our best general guidance." 
                        : isTransactional
                        ? "We don't have verified budget savings steps for this storefront yet — here's our best general guidance."
                        : "We don't have verified cancellation steps for this merchant yet — here's our best general guidance."}
                    </span>
                  </div>
                )}

                <p className="text-[11px] text-slate-600 leading-relaxed bg-white p-3.5 rounded-xl border border-slate-150 font-sans shadow-sm">
                  {guide.instructions}
                </p>

                {/* Action Buttons based on Cancellation Method */}
                <div className="flex gap-2">
                  {guide.method === 'deep_link' && guide.url && (
                    <a
                      href={guide.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="flex-1 py-2 bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 hover:text-emerald-600 rounded-xl text-xs font-sans font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm"
                    >
                      <span>Direct Cancel Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}

                  {guide.method === 'phone' && guide.phone_number && (
                    <a
                      href={`tel:${guide.phone_number}`}
                      className="flex-1 py-2 bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 hover:text-emerald-600 rounded-xl text-xs font-sans font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call Support ({guide.phone_number})</span>
                    </a>
                  )}

                  {guide.method === 'chat' && guide.url && (
                    <a
                      href={guide.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="flex-1 py-2 bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 hover:text-emerald-600 rounded-xl text-xs font-sans font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Open Live Chat</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {guide.script_tip && (
                  <div className="text-[10px] text-slate-500 leading-relaxed font-sans mt-1 pt-2.5 border-t border-slate-200">
                    <span className="font-bold text-amber-600 uppercase tracking-wider block mb-0.5">Strategy Tip:</span>
                    {guide.script_tip}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 font-sans">No direct cancel recipe loaded. Use the Gemini AI drafter below to generate a professional message.</p>
            )}
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl text-center font-sans shadow-sm">
            <span className="text-slate-500 text-xs font-bold block mb-1 uppercase tracking-wider">Audit Status: Ignored</span>
            <p className="text-[10px] text-slate-400 leading-normal">This subscription is ignored and permanently excluded from your monthly committed spend, active counts, and audits.</p>
          </div>
        )}

        {/* 4. Gemini Premium Copilot Segment */}
        {subscription.user_status !== 'ignored' && (
          <div className="border border-slate-200 bg-slate-50 p-4 rounded-2xl space-y-3 shadow-sm">
            
            <div className="flex items-center justify-between">
              <span className="text-xs font-sans font-bold text-slate-700 uppercase tracking-wider">
                {isUtility ? 'Gemini AI Bill Dispute Advocate' : (isTransactional ? 'Gemini AI Budget Advocate' : 'Gemini AI Script Advocate')}
              </span>
              
              {isPaidTier ? (
                <span className="text-[8px] bg-emerald-50 text-emerald-700 border border-emerald-200 font-sans font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  PRO ACTIVE
                </span>
              ) : (
                <button 
                  onClick={onUpgradePrompt}
                  className="text-[8px] bg-emerald-600 hover:bg-emerald-700 text-white font-sans font-bold px-2 py-1 rounded-full uppercase tracking-wider cursor-pointer shadow-sm"
                >
                  PRO UPGRADE
                </button>
              )}
            </div>

            <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
              {isUtility 
                ? 'Generate custom, highly persuasive dispute and negotiation letters server-side via Gemini AI based on your financial goals.' 
                : isTransactional
                ? 'Generate a custom, highly tailored budget reduction and cost-saving plan server-side via Gemini AI to optimize this merchant expense.'
                : 'Generate custom, highly persuasive cancellation script server-side via Gemini AI based on your financial goals.'}
            </p>

            {isPaidTier ? (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-sans">
                    {isUtility ? 'Dispute Context' : (isTransactional ? 'Savings Motivation' : 'Cancellation Motive')}
                  </label>
                  <select
                    value={selectedReason}
                    onChange={(e) => setSelectedReason(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-sans text-slate-700 focus:outline-none focus:border-emerald-400 cursor-pointer shadow-sm"
                  >
                    {reasonsList.map((reason) => (
                      <option key={reason} value={reason}>{reason}</option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleGenerateScript}
                  disabled={loadingScript}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-xl text-xs font-bold font-sans uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/10"
                >
                  {loadingScript ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{isUtility ? 'DRAFTING DISPUTE LETTER...' : (isTransactional ? 'OPTIMIZING BUDGET PLAN...' : 'DRAFTING DISPUTE TEXT...')}</span>
                    </>
                  ) : (
                    <span>{isUtility ? 'GENERATE DISPUTE LETTER' : (isTransactional ? 'GENERATE BUDGET PLAN' : 'GENERATE DEBATE LETTER')}</span>
                  )}
                </button>

                <AnimatePresence>
                  {generatedScript && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-3 pt-3 border-t border-slate-200"
                    >
                      <div className="relative">
                        <pre className="bg-white p-3 rounded-xl border border-slate-200 text-[10px] text-slate-600 whitespace-pre-wrap font-sans leading-relaxed max-h-48 overflow-y-auto shadow-sm">
                          {generatedScript}
                        </pre>
                        <button
                          onClick={handleCopy}
                          className="absolute top-2 right-2 p-1.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg transition-colors cursor-pointer"
                          title="Copy to clipboard"
                        >
                          {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>

                      {negotiationTips.length > 0 && (
                        <div className="bg-white p-3.5 rounded-xl border border-slate-150 space-y-1.5 text-left font-sans shadow-sm">
                          <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider block">
                            {isUtility ? '🗣️ AUDITOR DISPUTE TIPS:' : (isTransactional ? '🗣️ BUDGET OPTIMIZATION TIPS:' : '🗣️ AUDITOR DISPUTE TIPS:')}
                          </span>
                          <ul className="list-disc list-inside text-[10px] text-slate-500 space-y-1 pl-1 leading-normal">
                            {negotiationTips.map((tip, idx) => (
                              <li key={idx} className="marker:text-slate-300">{tip}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Log Call Outcome Toggle & Form */}
                      <div className="pt-3 border-t border-slate-150 space-y-3">
                        <button
                          type="button"
                          onClick={() => setShowLogForm(!showLogForm)}
                          className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold font-sans uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <span>{showLogForm ? 'Hide Outcome Form' : 'Log Call Outcome'}</span>
                        </button>

                        {showLogForm && (
                          <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4 shadow-inner text-left">
                            <span className="text-[10px] font-bold text-slate-800 uppercase tracking-wider block border-b border-slate-100 pb-1">
                              Record Dispute Outcome
                            </span>

                            {/* Did you call? */}
                            <div className="space-y-1.5">
                              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                                Did you call the merchant?
                              </label>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setDidCall(true)}
                                  className={`flex-1 py-1.5 text-xs font-sans font-bold rounded-lg border transition-all ${
                                    didCall
                                      ? 'bg-emerald-50 border-emerald-400 text-emerald-700 shadow-sm'
                                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                  }`}
                                >
                                  Yes, I called
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDidCall(false)}
                                  className={`flex-1 py-1.5 text-xs font-sans font-bold rounded-lg border transition-all ${
                                    !didCall
                                      ? 'bg-amber-50 border-amber-400 text-amber-700 shadow-sm'
                                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                  }`}
                                >
                                  No, other method
                                </button>
                              </div>
                            </div>

                            {/* Outcome dropdown */}
                            <div className="space-y-1.5">
                              <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                                Negotiation Outcome
                              </label>
                              <select
                                value={negotiationOutcome}
                                onChange={(e) => setNegotiationOutcome(e.target.value as any)}
                                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-sans text-slate-700 focus:outline-none focus:border-emerald-400 cursor-pointer shadow-sm"
                              >
                                <option value="Saved money">Saved money (reduced rate)</option>
                                <option value="No change">No change (stuck with same rate)</option>
                                <option value="Cancelled">Cancelled subscription entirely</option>
                                <option value="Still pending">Still pending resolution</option>
                              </select>
                            </div>

                            {/* New Amount (if saved money) */}
                            {negotiationOutcome === 'Saved money' && (
                              <div className="space-y-1.5">
                                <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider font-sans">
                                  New monthly rate ($)
                                </label>
                                <div className="relative rounded-lg shadow-sm">
                                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                                    <span className="text-slate-400 text-xs font-sans">$</span>
                                  </div>
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max={subscription.amount}
                                    placeholder="e.g. 45.00"
                                    value={newAmount}
                                    onChange={(e) => setNewAmount(e.target.value)}
                                    className="w-full pl-6 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-sans text-slate-700 focus:outline-none focus:border-emerald-400"
                                  />
                                </div>
                                <span className="text-[8px] text-slate-400 font-sans block">
                                  Current billing rate is ${subscription.amount.toFixed(2)}. Enter the negotiated new rate.
                                </span>
                              </div>
                            )}

                            {/* Submit button */}
                            <button
                              type="button"
                              onClick={handleSubmitOutcome}
                              disabled={submittingOutcome}
                              className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-100 disabled:text-slate-400 text-white rounded-xl text-xs font-bold font-sans uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/10"
                            >
                              {submittingOutcome ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Logging outcome...</span>
                                </>
                              ) : (
                                <span>Submit Call Outcome</span>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 p-6 rounded-xl text-center space-y-3 font-sans shadow-sm">
                <span className="text-lg">🔒</span>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Upgrade to unlock AI scripts</h4>
                <p className="text-[10px] text-slate-400 max-w-[240px] mx-auto leading-normal font-sans">
                  Unlock infinite Gemini-generated dispute and negotiation scripts, real-time rate inflation warning monitors, and priority negotiation tips.
                </p>
                <button
                  onClick={onUpgradePrompt}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-sm"
                >
                  VIEW PLAN METRICS
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
