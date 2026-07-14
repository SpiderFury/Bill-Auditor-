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
    <div className="bg-[#121214] rounded-sm border border-zinc-800 p-6 max-w-md w-full relative overflow-hidden font-sans text-left text-[#f4f4f6]">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#d97706]" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 font-mono">
            {isConfigured ? 'PLAID SECURE CONNECTION' : 'SANDBOX INSTANCE LINK'}
          </span>
        </div>
        {onClose && (
          <button 
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 text-xs font-mono uppercase transition-colors cursor-pointer"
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
              <h3 className="text-sm font-bold text-zinc-150 font-mono uppercase tracking-wider">Connect Institution</h3>
              <p className="text-[11px] text-zinc-500 mt-1 font-mono">
                Connect checking or credit cards to parsed transactions and run custom subscription detection loops.
              </p>
            </div>

            {checkingConfig ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 text-[#d97706] animate-spin" />
              </div>
            ) : isConfigured ? (
              <div className="space-y-4 mb-2">
                <div className="bg-[#161619] border border-zinc-800 p-3 rounded-sm text-[10px] text-[#d97706] flex items-start gap-2 font-mono">
                  <div>
                    <span className="font-bold block">PLAID ENDPOINT ACTIVE</span>
                    Valid client credentials loaded. Proceed to official sandbox authorization.
                  </div>
                </div>

                <button
                  onClick={() => handleRealPlaidLink()}
                  className="w-full py-2.5 bg-[#d97706] hover:bg-amber-600 rounded-sm text-xs font-bold font-mono text-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Shield className="w-4 h-4" />
                  Launch Official Plaid Link
                </button>

                <div className="text-[9px] text-zinc-600 text-center uppercase tracking-wider font-mono">or link a sandbox simulator profile</div>
              </div>
            ) : (
              <div className="bg-[#161619] border border-zinc-800 p-3 rounded-sm text-[10px] text-[#d97706] flex items-start gap-2 font-mono">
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
                    className="flex flex-col items-start p-3.5 bg-[#161619] hover:bg-[#1c1c20] hover:border-[#d97706] transition-all rounded-sm border border-zinc-800 text-left cursor-pointer group"
                  >
                    <div className="w-8 h-8 rounded-sm bg-zinc-950 border border-zinc-800 flex items-center justify-center text-[10px] font-bold font-mono text-[#d97706] group-hover:text-amber-400 group-hover:border-amber-600/30 transition-colors mb-2.5 shrink-0">
                      {getBankInitials(bank.name)}
                    </div>
                    <span className="text-xs font-bold text-zinc-300 font-mono uppercase">{bank.name}</span>
                    <span className="text-[9px] text-zinc-500 font-mono uppercase mt-0.5">
                      {isConfigured ? 'Plaid Core' : 'Simulator'}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-center gap-2 text-[9px] text-zinc-500 bg-[#161619] p-2.5 border border-zinc-850 rounded-sm font-mono uppercase">
              <Lock className="w-3.5 h-3.5" />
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
            <div className="flex items-center gap-2.5 pb-2 border-b border-zinc-800">
              <div className="w-8 h-8 rounded-sm bg-zinc-950 border border-zinc-800 flex items-center justify-center text-[10px] font-bold font-mono text-[#d97706] shrink-0">
                {getBankInitials(selectedBank)}
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase text-zinc-200 font-mono">{selectedBank}</h4>
                <span className="text-[9px] uppercase font-bold text-[#d97706] tracking-wider font-mono">Sandbox Authorize Gate</span>
              </div>
            </div>

            <form onSubmit={handleSubmitCredentials} className="space-y-4">
              <div>
                <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
                  Sandbox Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2 bg-[#161619] border border-zinc-800 rounded-sm text-xs font-mono text-zinc-200 focus:outline-none focus:border-zinc-650"
                />
              </div>

              <div>
                <label className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-1 font-mono">
                  Security Code
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-[#161619] border border-zinc-800 rounded-sm text-xs font-mono text-zinc-200 focus:outline-none focus:border-zinc-650"
                />
              </div>

              <div className="bg-[#161619] border border-zinc-800 p-3 rounded-sm text-[10px] text-zinc-500 font-mono space-y-1">
                <span className="font-bold text-[#d97706] uppercase">Sandbox Token Rules:</span>
                <p>Use <code className="bg-zinc-900 px-1 py-0.5 rounded text-zinc-200 font-bold">user_good</code> to inject active mock subscriptions with price hikes.</p>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('bank_select')}
                  className="flex-1 py-2 bg-transparent border border-zinc-800 text-zinc-400 hover:bg-zinc-900 rounded-sm text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-[#d97706] hover:bg-amber-600 rounded-sm text-xs font-bold font-mono text-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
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
              <Loader2 className="w-10 h-10 text-[#d97706] animate-spin" />
            </div>
            
            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-300 mb-1 font-mono">Securing Inbound Data Stream</h3>
            <p className="text-[10px] text-zinc-500 font-mono text-center max-w-xs min-h-[32px] uppercase">
              {loadingMsg}
            </p>

            <div className="w-full bg-zinc-900 h-1 rounded-sm overflow-hidden mt-6 max-w-xs border border-zinc-850">
              <motion.div 
                className="bg-[#d97706] h-full"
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
            <div className="w-12 h-12 bg-[#d97706]/10 border border-[#d97706]/30 rounded-sm flex items-center justify-center mx-auto mb-4 text-[#d97706] text-sm font-bold font-mono">
              OK
            </div>

            <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-200 mb-1 font-mono">Institution Linked</h3>
            <p className="text-[11px] text-zinc-500 max-w-xs mx-auto mb-6 font-mono">
              Secure pipeline authenticated with {selectedBank || 'Plaid Bank'}.
            </p>

            <div className="bg-[#161619] border border-zinc-850 p-4 rounded-sm max-w-xs mx-auto mb-6 space-y-2 font-mono text-[10px] text-zinc-400">
              <div className="flex justify-between">
                <span>ACCOUNT ID:</span>
                <span className="font-bold text-zinc-200">Checking (****{linkedAcc?.last_four})</span>
              </div>
              <div className="flex justify-between">
                <span>SCAN SPAN:</span>
                <span className="font-bold text-zinc-200">6 Months History</span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-zinc-800 text-[#d97706]">
                <span className="font-bold">SUBSCRIPTIONS FOUND:</span>
                <span className="font-bold">{detectedCount}</span>
              </div>
            </div>

            <button
              onClick={handleComplete}
              className="w-full py-2.5 bg-[#d97706] hover:bg-amber-600 text-black rounded-sm text-xs font-bold font-mono uppercase tracking-wider transition-colors flex items-center justify-center gap-1 cursor-pointer"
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
