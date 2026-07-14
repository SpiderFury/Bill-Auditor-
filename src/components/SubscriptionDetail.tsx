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
  onUpgradePrompt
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

  const getStatusButtonClass = (btnStatus: string, activeStatus: string) => {
    if (activeStatus === btnStatus) {
      switch (btnStatus) {
        case 'active': return 'bg-zinc-800 border-zinc-600 text-zinc-100';
        case 'flagged_unused': return 'bg-[#d97706]/10 border-[#d97706] text-[#d97706]';
        case 'cancelled': return 'bg-zinc-900 border-zinc-800 text-zinc-500 line-through';
        default: return 'bg-zinc-900 border-zinc-800 text-zinc-400';
      }
    }
    return 'bg-transparent border-zinc-800 text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200';
  };

  return (
    <div className="bg-[#121214] rounded-sm border border-zinc-800 overflow-hidden font-sans flex flex-col h-full max-h-[85vh] md:max-h-none">
      {/* Detail Header Panel */}
      <div className="bg-[#161619] p-5 border-b border-zinc-800 relative shrink-0">
        <div className="absolute top-4 right-4">
          {onClose && (
            <button 
              onClick={onClose}
              className="w-7 h-7 bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 flex items-center justify-center rounded-sm transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-sm bg-zinc-900 border border-zinc-800 flex items-center justify-center text-xs font-mono text-zinc-400">
            {subscription.category === 'ai_tools' ? 'AI' : 'SaaS'}
          </div>
          <div>
            <span className="text-[9px] uppercase font-bold text-[#d97706] font-mono tracking-wider">Audit Investigation</span>
            <h3 className="text-sm font-bold text-[#f4f4f6] font-mono tracking-tight">{subscription.merchant_normalized}</h3>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-zinc-800">
          <div>
            <span className="text-[9px] text-zinc-500 block font-mono uppercase tracking-wider">Active Rate</span>
            <span className="text-sm font-bold font-mono text-[#f4f4f6] mt-0.5 block">${subscription.amount.toFixed(2)}</span>
          </div>
          <div>
            <span className="text-[9px] text-zinc-500 block font-mono uppercase tracking-wider">Interval</span>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 mt-1 block font-mono">{subscription.cadence}</span>
          </div>
          <div>
            <span className="text-[9px] text-zinc-500 block font-mono uppercase tracking-wider">Next Ingress</span>
            <span className="text-xs font-bold text-[#d97706] mt-1 block font-mono uppercase">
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
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block font-mono">Verify Audit Status</span>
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
                className={`flex items-center justify-center gap-1.5 px-2 py-2 border text-[10px] font-mono font-bold uppercase rounded-sm cursor-pointer transition-all ${getStatusButtonClass(st.id, subscription.user_status)}`}
              >
                {st.icon}
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* 3. One-Tap Cancel Assist Segment */}
        {subscription.user_status !== 'ignored' ? (
          <div className="bg-[#161619] border border-zinc-800 p-4 rounded-sm space-y-3">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5 font-mono uppercase tracking-wider">
                <Trash2 className="w-3.5 h-3.5 text-[#d97706]" />
                {isUtility ? 'Bill Dispute Assist' : (isTransactional ? 'Budget Optimization Assist' : 'Cancellation Assist')}
              </span>
              <div className="flex items-center gap-2">
                {guide && guide.difficulty && (
                  <span className={`text-[8px] font-bold font-mono px-1.5 py-0.5 border rounded-sm tracking-wide uppercase ${
                    guide.difficulty.toLowerCase().includes('easy') 
                      ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60'
                      : guide.difficulty.toLowerCase().includes('call')
                      ? 'bg-amber-950/40 text-amber-400 border-amber-800/60'
                      : guide.difficulty.toLowerCase().includes('visit')
                      ? 'bg-sky-950/40 text-sky-400 border-sky-800/60'
                      : 'bg-rose-950/40 text-rose-400 border-rose-800/60'
                  }`}>
                    {guide.difficulty}
                  </span>
                )}
                {loadingGuide && <Loader2 className="w-3 h-3 text-zinc-500 animate-spin" />}
              </div>
            </div>

            {guide ? (
              <div className="space-y-3">
                {/* Verification Status Label */}
                {guide.is_verified ? (
                  <div className="text-[9px] font-mono text-emerald-400 font-bold bg-emerald-950/20 border border-emerald-900/30 px-2 py-1 rounded-sm flex items-center gap-1">
                    <span>✓</span> {isUtility ? 'Verified Utility Steps' : (isTransactional ? 'Verified Budget Steps' : 'Verified Merchant Steps')}
                  </div>
                ) : (
                  <div className="bg-amber-950/15 border border-amber-900/30 rounded-sm p-2 text-[10px] text-amber-200/90 font-mono leading-normal flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#d97706] shrink-0 mt-0.5" />
                    <span>
                      {isUtility 
                        ? "We don't have verified rate negotiation steps for this utility yet — here's our best general guidance." 
                        : isTransactional
                        ? "We don't have verified budget savings steps for this storefront yet — here's our best general guidance."
                        : "We don't have verified cancellation steps for this merchant yet — here's our best general guidance."}
                    </span>
                  </div>
                )}

                <p className="text-[11px] text-zinc-400 leading-relaxed bg-[#121214] p-3 rounded-sm border border-zinc-800 font-mono">
                  {guide.instructions}
                </p>

                {/* Action Buttons based on Cancellation Method */}
                <div className="flex gap-2">
                  {guide.method === 'deep_link' && guide.url && (
                    <a
                      href={guide.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="flex-1 py-2 bg-transparent border border-zinc-700 hover:border-[#d97706] text-zinc-300 hover:text-[#d97706] rounded-sm text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all"
                    >
                      <span>Direct Cancel Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}

                  {guide.method === 'phone' && guide.phone_number && (
                    <a
                      href={`tel:${guide.phone_number}`}
                      className="flex-1 py-2 bg-transparent border border-zinc-700 hover:border-[#d97706] text-zinc-300 hover:text-[#d97706] rounded-sm text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all"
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
                      className="flex-1 py-2 bg-transparent border border-zinc-700 hover:border-[#d97706] text-zinc-300 hover:text-[#d97706] rounded-sm text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-all"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Open Live Chat</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {guide.script_tip && (
                  <div className="text-[10px] text-zinc-500 leading-relaxed font-mono mt-1 pt-1 border-t border-zinc-800">
                    <span className="font-bold text-[#d97706] uppercase tracking-wider block mb-0.5">Strategy Tip:</span>
                    {guide.script_tip}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-zinc-500 font-mono">No direct cancel recipe loaded. Use the Gemini AI drafter below to generate a professional message.</p>
            )}
          </div>
        ) : (
          <div className="bg-[#161619] border border-zinc-800 p-4 rounded-sm text-center font-mono">
            <span className="text-[#d97706] text-xs font-bold block mb-1 uppercase tracking-wider">Audit Status: Ignored</span>
            <p className="text-[10px] text-zinc-500 leading-normal">This subscription is ignored and permanently excluded from your monthly committed spend, active counts, and audits.</p>
          </div>
        )}

        {/* 4. Gemini Premium Copilot Segment */}
        {subscription.user_status !== 'ignored' && (
          <div className="border border-zinc-800 bg-[#161619] p-4 rounded-sm space-y-3">
            
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider">
                {isUtility ? 'Gemini AI Bill Dispute Advocate' : (isTransactional ? 'Gemini AI Budget Advocate' : 'Gemini AI Script Advocate')}
              </span>
              
              {isPaidTier ? (
                <span className="text-[8px] bg-zinc-800 text-[#d97706] border border-zinc-700 font-mono font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider">
                  PRO ACTIVE
                </span>
              ) : (
                <button 
                  onClick={onUpgradePrompt}
                  className="text-[8px] bg-[#d97706] hover:bg-amber-600 text-black font-mono font-bold px-1.5 py-0.5 rounded-sm uppercase tracking-wider cursor-pointer"
                >
                  PRO UPGRADE
                </button>
              )}
            </div>

            <p className="text-[10px] text-zinc-500 font-mono leading-relaxed">
              {isUtility 
                ? 'Generate custom, highly persuasive dispute and negotiation letters server-side via Gemini AI based on your financial goals.' 
                : isTransactional
                ? 'Generate a custom, highly tailored budget reduction and cost-saving plan server-side via Gemini AI to optimize this merchant expense.'
                : 'Generate custom, highly persuasive cancellation script server-side via Gemini AI based on your financial goals.'}
            </p>

            {isPaidTier ? (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
                    {isUtility ? 'Dispute Context' : (isTransactional ? 'Savings Motivation' : 'Cancellation Motive')}
                  </label>
                  <select
                    value={selectedReason}
                    onChange={(e) => setSelectedReason(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-[#121214] border border-zinc-800 rounded-sm text-xs font-mono text-zinc-300 focus:outline-none focus:border-zinc-750 cursor-pointer"
                  >
                    {reasonsList.map((reason) => (
                      <option key={reason} value={reason}>{reason}</option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleGenerateScript}
                  disabled={loadingScript}
                  className="w-full py-2.5 bg-[#d97706] hover:bg-amber-600 disabled:bg-zinc-800 disabled:text-zinc-600 text-black rounded-sm text-xs font-bold font-mono uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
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
                      className="space-y-3 pt-3 border-t border-zinc-800"
                    >
                      <div className="relative">
                        <pre className="bg-[#121214] p-3 rounded-sm border border-zinc-850 text-[10px] text-zinc-300 whitespace-pre-wrap font-mono leading-relaxed max-h-48 overflow-y-auto">
                          {generatedScript}
                        </pre>
                        <button
                          onClick={handleCopy}
                          className="absolute top-2 right-2 p-1.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded-sm transition-colors cursor-pointer"
                          title="Copy to clipboard"
                        >
                          {copied ? <Check className="w-3 h-3 text-[#d97706]" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>

                      {negotiationTips.length > 0 && (
                        <div className="bg-[#121214] p-3 rounded-sm border border-zinc-850 space-y-1.5 text-left font-mono">
                          <span className="text-[9px] font-bold text-[#d97706] uppercase tracking-wider block">
                            {isUtility ? '🗣️ AUDITOR DISPUTE TIPS:' : (isTransactional ? '🗣️ BUDGET OPTIMIZATION TIPS:' : '🗣️ AUDITOR DISPUTE TIPS:')}
                          </span>
                          <ul className="list-disc list-inside text-[10px] text-zinc-400 space-y-1 pl-1 leading-normal">
                            {negotiationTips.map((tip, idx) => (
                              <li key={idx} className="marker:text-zinc-600">{tip}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="bg-[#121214] border border-zinc-800 p-4 rounded-sm text-center space-y-3 font-mono">
                <span className="text-lg">🔒</span>
                <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Upgrade to unlock AI scripts</h4>
                <p className="text-[10px] text-zinc-500 max-w-[240px] mx-auto leading-normal">
                  Unlock infinite Gemini-generated dispute and negotiation scripts, real-time rate inflation warning monitors, and priority negotiation tips.
                </p>
                <button
                  onClick={onUpgradePrompt}
                  className="px-4 py-1.5 bg-[#d97706] hover:bg-amber-600 text-black rounded-sm text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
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
