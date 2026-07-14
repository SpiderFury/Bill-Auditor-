import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, 
  Sparkles, 
  Bell, 
  Trash2, 
  Plus, 
  User as UserIcon, 
  Settings, 
  ChevronRight, 
  Loader2, 
  CheckCircle, 
  Lock, 
  AlertTriangle,
  LogOut,
  Moon,
  Laptop,
  Smartphone,
  Info
} from 'lucide-react';

import { User, LinkedAccount, DetectedSubscription, AlertNotification } from './types';
import { useCustomAlert } from './context/CustomAlertContext';
import PlaidLinkSimulator from './components/PlaidLinkSimulator';
import SubscriptionList from './components/SubscriptionList';
import SubscriptionDetail from './components/SubscriptionDetail';
import AlertsManager from './components/AlertsManager';
import ManualTransactionAdder from './components/ManualTransactionAdder';
import UpgradePaywall from './components/UpgradePaywall';
import LandingPage from './components/LandingPage';
import ProfileModal from './components/ProfileModal';

export default function App() {
  const { showAlert } = useCustomAlert();
  const [user, setUser] = useState<User | null>(null);
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [subscriptions, setSubscriptions] = useState<DetectedSubscription[]>([]);
  const [alerts, setAlerts] = useState<AlertNotification[]>([]);
  const [selectedSub, setSelectedSub] = useState<DetectedSubscription | null>(null);

  // UI state managers
  const [loading, setLoading] = useState(true);
  const [showPlaid, setShowPlaid] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [mobileSim, setMobileSim] = useState(false); // Toggle between mobile simulator and responsive bento grid
  const [emailInput, setEmailInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showDebug, setShowDebug] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('debug') === 'true' || 
             params.get('sandbox') === 'true' || 
             params.get('admin') === 'true' || 
             localStorage.getItem('debug_mode') === 'true';
    }
    return false;
  });

  // Sync debug mode from URL parameters
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('debug') === 'true' || params.get('sandbox') === 'true' || params.get('admin') === 'true') {
        localStorage.setItem('debug_mode', 'true');
        setShowDebug(true);
      } else if (params.get('debug') === 'false' || params.get('sandbox') === 'false' || params.get('admin') === 'false') {
        localStorage.removeItem('debug_mode');
        setShowDebug(false);
      }
    }
  }, []);

  // Fetch initial profile and assets
  useEffect(() => {
    async function initApp() {
      try {
        const savedUserId = localStorage.getItem("bill_auditor_userId");
        const url = savedUserId 
          ? `/api/auth/current?userId=${encodeURIComponent(savedUserId)}` 
          : '/api/auth/current';
        
        const profileRes = await fetch(url, {
          headers: savedUserId ? { 'x-user-id': savedUserId } : {}
        });
        const profileData = await profileRes.json();
        if (profileData.user) {
          setUser(profileData.user);
          await refreshData(profileData.user.id);
        } else {
          localStorage.removeItem("bill_auditor_userId");
        }
      } catch (err) {
        console.error("Initialization failed:", err);
      } finally {
        setLoading(false);
      }
    }
    initApp();
  }, []);

  const isPopStateChange = useRef(false);
  const isInitial = useRef(true);

  // Sync React state changes to browser history
  useEffect(() => {
    if (loading) return; // Wait until initial profile/core data check completes

    if (isPopStateChange.current) {
      // This state update came from a browser Back/Forward click, so do not push to history
      isPopStateChange.current = false;
      return;
    }

    let view = 'landing';
    let subId = undefined;
    if (user) {
      if (selectedSub) {
        view = 'detail';
        subId = selectedSub.id;
      } else {
        view = 'dashboard';
      }
    } else if (showLogin) {
      view = 'login';
    }

    const currentState = window.history.state;
    const isDifferent = !currentState || currentState.view !== view || currentState.subId !== subId;

    if (isDifferent) {
      if (isInitial.current) {
        window.history.replaceState({ view, subId }, '');
        isInitial.current = false;
      } else {
        window.history.pushState({ view, subId }, '');
      }
    }
  }, [user, showLogin, selectedSub, loading]);

  // Listen for browser Back/Forward events (popstate)
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (!state) return;

      isPopStateChange.current = true;

      if (state.view === 'landing') {
        setUser(null);
        setShowLogin(false);
        setSelectedSub(null);
      } else if (state.view === 'login') {
        setUser(null);
        setShowLogin(true);
        setSelectedSub(null);
      } else if (state.view === 'dashboard') {
        setShowLogin(false);
        setSelectedSub(null);
      } else if (state.view === 'detail') {
        setShowLogin(false);
        if (state.subId) {
          const found = subscriptions.find(s => s.id === state.subId);
          if (found) {
            setSelectedSub(found);
          } else {
            setSelectedSub(prev => (prev && prev.id === state.subId ? prev : null));
          }
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [subscriptions]);

  const refreshData = async (userId: string) => {
    try {
      const [accRes, subRes, alertRes, userRes] = await Promise.all([
        fetch(`/api/plaid/accounts?userId=${userId}`),
        fetch(`/api/subscriptions?userId=${userId}`),
        fetch(`/api/alerts?userId=${userId}`),
        fetch(`/api/auth/current?userId=${encodeURIComponent(userId)}`)
      ]);

      const [accData, subData, alertData, userData] = await Promise.all([
        accRes.json(),
        subRes.json(),
        alertRes.json(),
        userRes.json()
      ]);

      setAccounts(accData.accounts || []);
      setSubscriptions(subData.subscriptions || []);
      setAlerts(alertData.alerts || []);
      if (userData.user) {
        setUser(userData.user);
      }
      
      // Update selected subscription to stay fresh if already opened
      if (selectedSub) {
        const freshSub = (subData.subscriptions || []).find((s: DetectedSubscription) => s.id === selectedSub.id);
        if (freshSub) {
          setSelectedSub(freshSub);
        }
      }
    } catch (err) {
      console.error("Error refreshing core data:", err);
    }
  };

  // Auth: Email login mock (registers instantly if account is new)
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput })
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("bill_auditor_userId", data.user.id);
        setUser(data.user);
        await refreshData(data.user.id);
      }
    } catch (err) {
      console.error(err);
      showAlert("Failed to login simulated user.", { type: 'error', title: 'AUTHENTICATION ERROR' });
    } finally {
      setAuthLoading(false);
    }
  };

  // Disconnect simulated Plaid bank
  const handleDisconnectAccount = async (accountId: string) => {
    if (!user) return;

    try {
      const res = await fetch('/api/plaid/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, accountId })
      });
      const data = await res.json();
      if (data.success) {
        setSelectedSub(null);
        await refreshData(user.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Audit: Modify tracking states of subscriptions
  const handleStatusUpdate = async (subId: string, status: any) => {
    if (!user) return;
    try {
      const res = await fetch('/api/subscriptions/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, subscriptionId: subId, status })
      });
      const data = await res.json();
      if (data.success) {
        await refreshData(user.id);
        if (status === 'ignored') {
          setSelectedSub(null);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Alerts Management
  const handleMarkAlertRead = async (alertId: string) => {
    // Optimistically update the alerts list on the frontend immediately
    setAlerts((prevAlerts) =>
      prevAlerts.map((alert) =>
        alert.id === alertId ? { ...alert, read: true } : alert
      )
    );

    try {
      const res = await fetch('/api/alerts/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId })
      });
      const data = await res.json();
      if (data.success && user) {
        await refreshData(user.id);
      }
    } catch (err) {
      console.error(err);
      if (user) {
        await refreshData(user.id);
      }
    }
  };

  const handleClearAllAlerts = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/alerts/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id })
      });
      const data = await res.json();
      if (data.success) {
        await refreshData(user.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Paywall upgrade
  const handleUpgradeComplete = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/auth/update-tier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, tier: 'paid' })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setShowPaywall(false);
        showAlert("🎉 Congratulations! You have upgraded to Bill Auditor Pro. AI Cancellation Scripts are now fully unlocked.", { type: 'success', title: 'UPGRADE SUCCESS' });
        await refreshData(user.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Simulate logout
  const handleLogout = async () => {
    localStorage.removeItem("bill_auditor_userId");
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error("Failed to call backend logout:", err);
    }
    setUser(null);
    setShowLogin(false);
    setEmailInput('');
    setShowProfile(false);
    setAccounts([]);
    setSubscriptions([]);
    setAlerts([]);
    setSelectedSub(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0e0e10] flex flex-col items-center justify-center font-sans">
        <Loader2 className="w-8 h-8 text-[#d97706] animate-spin" />
        <span className="text-xs font-mono text-zinc-400 mt-4 tracking-wider uppercase">AUDITING WORKSPACE ENVIRONMENT...</span>
      </div>
    );
  }

  // Define main layout JSX to reuse between mobile frame and responsive frame
  const renderDashboardContent = () => (
    <div className="space-y-6">
      {/* 1. Subscriptions Audit Section */}
      <SubscriptionList 
        subscriptions={subscriptions} 
        onSelect={(sub) => setSelectedSub(sub)} 
        selectedSubId={selectedSub?.id}
      />

      {/* 2. Plaid Linked Bank Sources */}
      <div className="bg-[#121214] rounded-sm border border-zinc-800 p-5 space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#f4f4f6]">Linked Bank Sources</h4>
            <p className="text-[10px] text-zinc-500 font-mono mt-0.5">Read-only transaction endpoints</p>
          </div>
          
          <button
            onClick={() => setShowPlaid(true)}
            className="px-3 py-1.5 bg-[#d97706] hover:bg-amber-600 text-black text-xs font-mono font-bold rounded-sm flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3 h-3" />
            LINK SOURCE
          </button>
        </div>

        {accounts.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-zinc-800 rounded-sm bg-[#161619] p-4">
            <span className="text-xl">💳</span>
            <h5 className="text-xs font-bold text-zinc-300 mt-2 font-mono uppercase tracking-wider">No Bank Sources Linked</h5>
            <p className="text-[10px] text-zinc-500 mt-1 max-w-[240px] mx-auto leading-relaxed">
              Link simulated accounts to ingest checking records and run the subscription detection audit.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {accounts.map((acc) => {
              const isConfirming = disconnectingId === acc.id;
              return (
                <div 
                  key={acc.id}
                  className="flex justify-between items-center p-3 bg-[#161619] border border-zinc-800 rounded-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-mono text-zinc-400">🏦</span>
                    <div>
                      <h5 className="text-xs font-bold text-zinc-300 font-mono uppercase">{acc.institution_name}</h5>
                      <span className="text-[9px] text-zinc-500 font-mono capitalize">{acc.account_type} ••••{acc.last_four}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isConfirming ? (
                      <>
                        <button
                          onClick={() => {
                            handleDisconnectAccount(acc.id);
                            setDisconnectingId(null);
                          }}
                          className="px-2 py-1 bg-red-950/40 border border-red-900/60 hover:bg-red-900/60 hover:border-red-500 text-red-400 text-[10px] font-mono font-bold rounded-sm cursor-pointer transition-all uppercase"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setDisconnectingId(null)}
                          className="px-2 py-1 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 text-[10px] font-mono font-bold rounded-sm cursor-pointer transition-all uppercase"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setDisconnectingId(acc.id)}
                        className="px-2 py-1 border border-zinc-800 hover:border-[#d97706] hover:bg-zinc-800 text-zinc-400 hover:text-[#d97706] text-[10px] font-mono font-bold rounded-sm cursor-pointer transition-all"
                      >
                        DISCONNECT
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Alerts manager and manual adder on mobile (stacked) or inline */}
      {!selectedSub && (
        <div className="space-y-6">
          <AlertsManager 
            alerts={alerts}
            onMarkRead={handleMarkAlertRead}
            onClearAll={handleClearAllAlerts}
            onSelectSubscription={(subId) => {
              const s = subscriptions.find((item) => item.id === subId);
              if (s) setSelectedSub(s);
            }}
          />

          {showDebug && (
            <ManualTransactionAdder 
              userId={user!.id}
              onTransactionAdded={async () => {
                await refreshData(user!.id);
              }}
            />
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0e0e10] text-[#f4f4f6] font-sans pb-16">
      
      {/* Main Header / Top Controls */}
      <header className="bg-[#121214] border-b border-zinc-800/80 px-6 py-4 sticky top-0 z-40 backdrop-blur-md bg-opacity-95">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-sm bg-[#d97706] flex items-center justify-center text-black font-mono font-bold text-xs">
              AUD
            </div>
            <div>
              <h1 className="text-xs font-bold text-zinc-100 uppercase tracking-widest font-mono flex items-center gap-1.5">
                BILL AUDITOR
                <span className="text-[9px] bg-zinc-800 border border-zinc-700 text-zinc-400 px-1.5 py-0.5 rounded-sm font-mono font-bold uppercase tracking-wider">
                  LEDGER V1
                </span>
              </h1>
              <p className="text-[10px] text-zinc-500 font-mono">Precision Subscription Detection & Audit Copilot</p>
            </div>
          </div>

          {/* Device Simulator and Account Control Bar */}
          <div className="flex items-center gap-3">
            {/* Simulation mode switcher */}
            <div className="hidden sm:flex items-center bg-[#161619] p-0.5 rounded-sm border border-zinc-800">
              <button
                onClick={() => setMobileSim(false)}
                className={`px-2.5 py-1 rounded-sm text-[10px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  !mobileSim 
                    ? 'bg-zinc-800 text-[#f4f4f6]' 
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Spacious Desktop Bento Layout"
              >
                <Laptop className="w-3 h-3" />
                DESKTOP
              </button>
              <button
                onClick={() => setMobileSim(true)}
                className={`px-2.5 py-1 rounded-sm text-[10px] font-mono font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  mobileSim 
                    ? 'bg-zinc-800 text-[#f4f4f6]' 
                    : 'text-zinc-500 hover:text-zinc-300'
                }`}
                title="Mobile Simulator Phone Frame"
              >
                <Smartphone className="w-3 h-3" />
                MOBILE SIM
              </button>
            </div>

            {user && (
              <div className="flex items-center gap-2 bg-[#121214] border border-zinc-800 p-1.5 pl-3 rounded-sm">
                {/* Profile/Account Icon Button */}
                <button
                  onClick={() => setShowProfile(true)}
                  className="p-1.5 bg-[#161619] hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-[#d97706] hover:text-amber-500 rounded-sm transition-colors cursor-pointer"
                  title="View Profile / Account Details"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                </button>

                <div className="text-right">
                  <div className="text-[10px] font-bold text-zinc-300 font-mono truncate max-w-[120px]" title={user.name ? `${user.name} (${user.email})` : user.email}>
                    {user.name || user.email}
                  </div>
                  <button
                    onClick={() => setShowProfile(true)}
                    className="text-[9px] font-bold uppercase text-[#d97706] tracking-wider hover:underline block cursor-pointer font-mono"
                  >
                    TIER: {user.subscription_tier === 'paid' ? 'PRO PAID' : 'STANDARD'}
                  </button>
                </div>
                
                <button
                  onClick={handleLogout}
                  className="p-1.5 bg-[#161619] hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-400 hover:text-rose-500 rounded-sm transition-colors cursor-pointer"
                  title="Log out mock user"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 pt-6">
        
        {/* Unauthenticated Mock Login Gate */}
        {!user ? (
          !showLogin ? (
            <LandingPage onTryDemo={() => setShowLogin(true)} />
          ) : (
            <div className="max-w-md mx-auto bg-[#121214] border border-zinc-800 rounded-sm p-6 text-center mt-12 space-y-6 relative">
              <button 
                onClick={() => setShowLogin(false)}
                className="absolute top-4 left-4 text-[10px] font-mono text-[#d97706] hover:text-amber-500 transition-colors uppercase cursor-pointer flex items-center gap-1"
              >
                &larr; BACK
              </button>
              <div className="w-12 h-12 bg-[#d97706] rounded-sm flex items-center justify-center text-black text-sm font-mono font-bold mx-auto mt-2">
                AUD
              </div>

              <div>
                <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-widest font-mono">Audit Terminal Access</h3>
                <p className="text-[11px] text-zinc-500 mt-1 max-w-[280px] mx-auto leading-relaxed font-mono">
                  Log in securely to start auditing your transaction streams, managing AI software sprawl, and generating automated cancellation scripts.
                </p>
              </div>

              <form onSubmit={handleAuth} className="space-y-4">
                <div className="text-left">
                  <label className="block text-[9px] font-bold text-zinc-400 uppercase tracking-wider mb-1 font-mono">
                    Auditor / User Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="example@gmail.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full px-3 py-2 bg-[#161619] border border-zinc-800 rounded-sm text-xs font-mono text-zinc-200 focus:outline-none focus:border-zinc-650"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 bg-[#d97706] hover:bg-amber-600 disabled:bg-zinc-800 text-black rounded-sm text-xs font-bold font-mono uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {authLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>LAUNCHING SIMULATION TERMINAL...</span>
                    </>
                  ) : (
                    <span>LAUNCH LIVE AUDIT SESSION</span>
                  )}
                </button>
              </form>

              <div className="bg-[#161619] p-3 rounded-sm border border-zinc-800 text-[10px] text-zinc-500 leading-normal flex items-start gap-1.5 text-left font-mono">
                <Info className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                <span>Enter any testing email to get started, then connect a bank account to generate your audit trail. No real bank required in Sandbox mode.</span>
              </div>
            </div>
          )
        ) : (
          
          /* Authenticated Dashboard Panel */
          <div>
            <AnimatePresence mode="wait">
              
              {/* --- VIEW MODE A: MOBILE SIMULATOR DEVICE WRAPPER --- */}
              {mobileSim ? (
                <motion.div
                  key="sim"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex justify-center pt-2"
                >
                  {/* Phone Bezel */}
                  <div className="w-[380px] h-[780px] bg-zinc-950 rounded-[40px] p-3.5 shadow-2xl border-[6px] border-zinc-800 relative flex flex-col overflow-hidden">
                    {/* Speaker/Camera Island */}
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-5 bg-zinc-950 rounded-b-2xl z-50 flex items-center justify-center">
                      <div className="w-12 h-1 bg-slate-800 rounded-full mb-1" />
                    </div>

                    {/* Interactive App Screen Canvas */}
                    <div className="bg-[#0e0e10] flex-1 rounded-[30px] overflow-y-auto overflow-x-hidden p-4 relative no-scrollbar flex flex-col border border-zinc-800">
                      {/* Inner mobile app wrapper */}
                      <div className="flex-1 space-y-5 pb-8 pt-4">
                        {renderDashboardContent()}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                
                /* --- VIEW MODE B: FULL RESPONSIVE BENTO GRID DESKTOP VIEW --- */
                <motion.div
                  key="bento"
                  initial={{ opacity: 0, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                  {/* Left Bento Column (Audit Pipeline & Linked accounts) */}
                  <div className="lg:col-span-7 space-y-6">
                    {renderDashboardContent()}
                  </div>

                  {/* Right Bento Column (Active Detail, Alerts & Tools) */}
                  <div className="lg:col-span-5 space-y-6">
                    <AnimatePresence mode="wait">
                      {selectedSub ? (
                        <motion.div
                          key="detail"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                        >
                          <SubscriptionDetail
                            subscription={selectedSub}
                            userId={user.id}
                            userEmail={user.email}
                            isPaidTier={user.subscription_tier === 'paid'}
                            onStatusUpdate={handleStatusUpdate}
                            onClose={() => setSelectedSub(null)}
                            onUpgradePrompt={() => setShowPaywall(true)}
                          />
                        </motion.div>
                      ) : (
                        <motion.div
                          key="empty-detail"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="space-y-6"
                        >
                          {/* Instructions card */}
                          <div className="bg-[#121214] text-zinc-300 rounded-sm p-6 border border-zinc-800 text-center space-y-3 relative overflow-hidden">
                            <span className="text-2xl block text-center">📋</span>
                            <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-zinc-200">Deep Audit Inspector</h4>
                            <p className="text-[11px] text-zinc-500 leading-relaxed max-w-[280px] mx-auto font-mono">
                              Select a detected subscription card in the pipeline list to view historical price shifts, cancellation instructions, and access the server-side Gemini AI script drafter.
                            </p>
                          </div>

                          <AlertsManager 
                            alerts={alerts}
                            onMarkRead={handleMarkAlertRead}
                            onClearAll={handleClearAllAlerts}
                            onSelectSubscription={(subId) => {
                              const s = subscriptions.find((item) => item.id === subId);
                              if (s) setSelectedSub(s);
                            }}
                          />

                          {showDebug && (
                            <ManualTransactionAdder 
                              userId={user.id}
                              onTransactionAdded={async () => {
                                await refreshData(user.id);
                              }}
                            />
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* --- FLOATING SECURE PLATFORM MODAL SLIDE-INS --- */}
      <AnimatePresence>
        
        {/* Plaid Link flow Dialog Modal */}
        {showPlaid && user && (
          <div className="fixed inset-0 z-50 bg-[#000000]/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="w-full max-w-md"
            >
              <PlaidLinkSimulator
                userId={user.id}
                onSuccess={async (acc, subCount) => {
                  setShowPlaid(false);
                  await refreshData(user.id);
                }}
                onClose={() => setShowPlaid(false)}
              />
            </motion.div>
          </div>
        )}

        {/* Upgrade pricing flat Paywall Modal */}
        {showPaywall && user && (
          <div className="fixed inset-0 z-50 bg-[#000000]/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="w-full max-w-md"
            >
              <UpgradePaywall
                onUpgradeComplete={handleUpgradeComplete}
                onClose={() => setShowPaywall(false)}
              />
            </motion.div>
          </div>
        )}

        {/* Profile/Account Modal */}
        {showProfile && user && (
          <ProfileModal
            user={user}
            accounts={accounts}
            onClose={() => setShowProfile(false)}
            onUpgradePrompt={() => setShowPaywall(true)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
