import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, ArrowRight, Loader2, Lock } from 'lucide-react';
import { LinkedAccount } from '../types';
import { useCustomAlert } from '../context/CustomAlertContext';

declare global {
  interface Window {
    Plaid: any;
  }
}

interface PlaidLinkSimulatorProps {
  userId: string;
  onSuccess: (account: LinkedAccount, subCount: number) => void;
  onClose?: () => void;
}

const POPULAR_BANKS = [
  { name: 'Chase Bank' },
  { name: 'Wells Fargo' },
  { name: 'Bank of America' },
  { name: 'Silicon Valley Bank' },
  { name: 'Capital One' },
  { name: 'Fidelity' }
];

const getBankInitials = (name: string): string => {
  if (name.toLowerCase().includes('chase')) return 'CH';
  if (name.toLowerCase().includes('wells')) return 'WF';
  if (name.toLowerCase().includes('america')) return 'BA';
  if (name.toLowerCase().includes('silicon')) return 'SV';
  if (name.toLowerCase().includes('capital')) return 'CO';
  if (name.toLowerCase().includes('fidelity')) return 'FI';
  return name.substring(0, 2).toUpperCase();
};

const loadPlaidScript = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (window.Plaid) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.plaid.com/link/v2/stable/link-initialize.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Plaid Link script'));
    document.head.appendChild(script);
  });
};

export default function PlaidLinkSimulator({ userId, onSuccess, onClose }: PlaidLinkSimulatorProps) {
  const { showAlert } = useCustomAlert();
  const [step, setStep] = useState<'bank_select' | 'credentials' | 'analyzing' | 'success'>('bank_select');
  const [selectedBank, setSelectedBank] = useState<string>('');
  const [username, setUsername] = useState('user_good');
  const [password, setPassword] = useState('••••••••');
  const [loadingMsg, setLoadingMsg] = useState('Connecting secure bank API tunnels...');
  const [detectedCount, setDetectedCount] = useState(0);
  const [linkedAcc, setLinkedAcc] = useState<LinkedAccount | null>(null);

  // Real Plaid integration states
  const [isConfigured, setIsConfigured] = useState<boolean>(false);
  const [checkingConfig, setCheckingConfig] = useState<boolean>(true);

  useEffect(() => {
    async function checkConfig() {
      try {
        const res = await fetch('/api/plaid/config');
        const data = await res.json();
        setIsConfigured(!!data.configured);
      } catch (err) {
        console.error("Error checking Plaid config:", err);
        setIsConfigured(false);
      } finally {
        setCheckingConfig(false);
      }
    }
    checkConfig();
  }, []);

  const handleSelectBank = (bankName: string) => {
    setSelectedBank(bankName);
    if (isConfigured) {
      handleRealPlaidLink(bankName);
    } else {
      setStep('credentials');
    }
  };

  const handleRealPlaidLink = async (bankName: string = 'Plaid Bank') => {
    setStep('analyzing');
    setLoadingMsg('Initializing secure Plaid Link handshake...');
    
    try {
      await loadPlaidScript();
      
      const res = await fetch('/api/plaid/create-link-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      const data = await res.json();
      if (!data.success || !data.link_token) {
        throw new Error(data.error || "Could not retrieve Link Token from backend.");
      }

      const linkToken = data.link_token;

      const handler = window.Plaid.create({
        token: linkToken,
        onSuccess: async (public_token: string, metadata: any) => {
          setStep('analyzing');
          setLoadingMsg('Plaid authorization code verified. Exchanging keys...');
          
          const phases = [
            { msg: 'Connecting to institution API endpoints...', delay: 1000 },
            { msg: 'Downloading 6 months of bank transaction histories...', delay: 2500 },
            { msg: 'Normalizing merchant names and categorizing spending...', delay: 4000 },
            { msg: 'Running clustering rules to detect subscriptions...', delay: 5500 }
          ];

          phases.forEach((p) => {
            setTimeout(() => {
              setLoadingMsg(p.msg);
            }, p.delay);
          });

          try {
            const exchangeRes = await fetch('/api/plaid/exchange-public-token', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId,
                public_token,
                institutionName: metadata?.institution?.name || bankName
              })
            });
            const exchangeData = await exchangeRes.json();

            if (exchangeData.success) {
              setDetectedCount(exchangeData.subscriptionsCount);
              setLinkedAcc(exchangeData.linkedAccount);
              setStep('success');
            } else {
              throw new Error(exchangeData.error || "Public token exchange failed.");
            }
          } catch (exchangeErr: any) {
            console.error("Exchange error:", exchangeErr);
            showAlert("Plaid Link exchange failed: " + exchangeErr.message, { type: 'error', title: 'PLAID LINK ERROR' });
            setStep('bank_select');
          }
        },
        onExit: (err: any, metadata: any) => {
          console.log("Plaid Link exited:", err, metadata);
          setStep('bank_select');
        }
      });

      handler.open();

    } catch (err: any) {
      console.error("Plaid Link error:", err);
      showAlert("Plaid Link Error: " + err.message, { type: 'error', title: 'PLAID SDK ERROR' });
      setStep('bank_select');
    }
  };

  const handleSubmitCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep('analyzing');

    const phases = [
      { msg: 'Decrypting credentials and linking account...', delay: 1000 },
      { msg: 'Fetching 6 months of raw transaction histories...', delay: 2500 },
      { msg: 'Running clustering rules & normalizing merchant names...', delay: 4200 },
      { msg: 'Analyzing billing dates & spotting price hikes with AI...', delay: 5800 }
    ];

    phases.forEach((p) => {
      setTimeout(() => {
        setLoadingMsg(p.msg);
      }, p.delay);
    });

    try {
      const res = await fetch('/api/plaid/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, institutionName: selectedBank })
      });
      const data = await res.json();

      setTimeout(() => {
        if (data.success) {
          setDetectedCount(data.subscriptionsCount);
          setLinkedAcc(data.linkedAccount);
          setStep('success');
        } else {
          showAlert("Connection error: " + (data.error || "Unknown"), { type: 'error', title: 'CONNECTION ERROR' });
          setStep('bank_select');
        }
      }, 7000);

    } catch (err) {
      console.error(err);
      showAlert("Failed to connect to simulation backend.", { type: 'error', title: 'SIMULATION ERROR' });
      setStep('bank_select');
    }
  };

  const handleComplete = () => {
    if (linkedAcc) {
      onSuccess(linkedAcc, detectedCount);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-md w-full relative overflow-hidden font-sans text-left text-slate-600 shadow-2xl">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-150">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-600" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {isConfigured ? 'PLAID SECURE CONNECTION' : 'SANDBOX INSTANCE LINK'}
          </span>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xs font-sans uppercase transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {step === 'bank_select' && (
          <motion.div
            key="bank"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">Connect Institution</h3>
              <p className="text-[11px] text-slate-400 mt-1">
                Connect checking or credit cards to parsed transactions and run custom subscription detection loops.
              </p>
            </div>

            {checkingConfig ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 text-emerald-600 animate-spin" />
              </div>
            ) : isConfigured ? (
              <div className="space-y-4 mb-2">
                <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-[10px] text-emerald-600 flex items-start gap-2 font-sans shadow-inner">
                  <div>
                    <span className="font-bold block">PLAID ENDPOINT ACTIVE</span>
                    Valid client credentials loaded. Proceed to official sandbox authorization.
                  </div>
                </div>

                <button
                  onClick={() => handleRealPlaidLink()}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-xs font-bold text-white uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
                >
                  <Shield className="w-4 h-4" />
                  Launch Official Plaid Link
                </button>

                <div className="text-[9px] text-slate-400 text-center uppercase tracking-wider">or link a sandbox simulator profile</div>
              </div>
            ) : (
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-[10px] text-emerald-600 flex items-start gap-2 font-sans shadow-inner">
                <div>
                  <span className="font-bold block">SANDBOX SIMULATION ACTIVE</span>
                  Simulated bank sources link checking histories directly in local memory.
                </div>
              </div>
            )}

            {!checkingConfig && (
              <div className="grid grid-cols-2 gap-2 mb-2">
                {POPULAR_BANKS.map((bank) => (
                  <button
                    key={bank.name}
                    onClick={() => handleSelectBank(bank.name)}
                    className="flex flex-col items-start p-3.5 bg-white hover:bg-slate-50 hover:border-emerald-400 transition-all rounded-xl border border-slate-200 text-left cursor-pointer group shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-xs font-bold font-sans text-slate-600 group-hover:text-emerald-600 group-hover:border-emerald-200 group-hover:bg-emerald-50/50 transition-colors mb-2.5 shrink-0 shadow-inner">
                      {getBankInitials(bank.name)}
                    </div>
                    <span className="text-xs font-bold text-slate-850 font-sans">{bank.name}</span>
                    <span className="text-[9px] text-slate-400 font-sans uppercase mt-0.5">
                      {isConfigured ? 'Plaid Core' : 'Simulator'}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-center gap-2 text-[9px] text-slate-400 bg-slate-50 p-2.5 border border-slate-200 rounded-xl font-sans shadow-inner">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              <span>Read-only credentials. Zero persist risk.</span>
            </div>
          </motion.div>
        )}

        {step === 'credentials' && (
          <motion.div
            key="creds"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-150">
              <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-xs font-bold text-slate-600 shrink-0 shadow-inner">
                {getBankInitials(selectedBank)}
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-800 font-sans">{selectedBank}</h4>
                <span className="text-[9px] uppercase font-bold text-emerald-600 tracking-wider font-sans">Sandbox Authorize Gate</span>
              </div>
            </div>

            <form onSubmit={handleSubmitCredentials} className="space-y-4">
              <div>
                <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-sans">
                  Sandbox Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-700 focus:outline-none focus:border-emerald-400 shadow-inner"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-sans">
                  Security Code
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-700 focus:outline-none focus:border-emerald-400 shadow-inner"
                />
              </div>

              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-[10px] text-slate-500 font-sans space-y-1 shadow-inner">
                <span className="font-bold text-emerald-600 uppercase">Sandbox Token Rules:</span>
                <p>Use <code className="bg-slate-200 px-1 py-0.5 rounded text-emerald-600 font-sans font-bold">user_good</code> to inject active mock subscriptions with price hikes.</p>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('bank_select')}
                  className="flex-1 py-2 bg-transparent border border-slate-200 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-sans font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-xs font-bold text-white uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-emerald-600/10"
                >
                  AUTHORIZE LINK
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </motion.div>
        )}

        {step === 'analyzing' && (
          <motion.div
            key="analyzing"
            className="flex flex-col items-center justify-center py-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="relative mb-6">
              <Loader2 className="w-10 h-10 text-emerald-600 animate-spin" />
            </div>
            
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800 mb-1">Securing Inbound Data Stream</h3>
            <p className="text-[10px] text-slate-400 font-sans text-center max-w-xs min-h-[32px] uppercase">
              {loadingMsg}
            </p>

            <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden mt-6 max-w-xs border border-slate-200 shadow-inner">
              <motion.div 
                className="bg-emerald-600 h-full"
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 6.8, ease: 'easeInOut' }}
              />
            </div>
          </motion.div>
        )}

        {step === 'success' && (
          <motion.div
            key="success"
            className="text-center py-4"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-600 text-sm font-bold font-sans shadow-sm">
              OK
            </div>

            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800 mb-1">Institution Linked</h3>
            <p className="text-[11px] text-slate-400 max-w-xs mx-auto mb-6 font-sans">
              Secure pipeline authenticated with {selectedBank || 'Plaid Bank'}.
            </p>

            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl max-w-xs mx-auto mb-6 space-y-2 font-sans text-[10px] text-slate-500 shadow-inner">
              <div className="flex justify-between">
                <span>ACCOUNT ID:</span>
                <span className="font-bold text-slate-700">Checking (****{linkedAcc?.last_four})</span>
              </div>
              <div className="flex justify-between">
                <span>SCAN SPAN:</span>
                <span className="font-bold text-slate-700">6 Months History</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-slate-200 text-emerald-600">
                <span className="font-bold">SUBSCRIPTIONS FOUND:</span>
                <span className="font-bold">{detectedCount}</span>
              </div>
            </div>

            <button
              onClick={handleComplete}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold font-sans uppercase tracking-wider transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-lg shadow-emerald-600/10"
            >
              LAUNCH DASHBOARD
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
