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
import FeedbackButton from './components/FeedbackButton';
import FeedbackLog from './components/FeedbackLog';

export default function App() {
  const { showAlert } = useCustomAlert();
  const [user, setUser] = useState<User | null>(null);
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [subscriptions, setSubscriptions] = useState<DetectedSubscription[]>([]);
  const [alerts, setAlerts] = useState<AlertNotification[]>([]);
  const [negotiations, setNegotiations] = useState<any[]>([]);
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
  const [viewFeedbackLog, setViewFeedbackLog] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return window.location.pathname === '/feedback-log' || params.get('view') === 'feedback' || params.get('admin') === 'feedback';
    }
    return false;
  });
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

    if (viewFeedbackLog) {
      if (window.location.pathname !== '/feedback-log') {
        window.history.pushState({ view: 'feedback-log' }, '', '/feedback-log');
      }
      return;
    } else {
      if (window.location.pathname === '/feedback-log') {
        window.history.pushState({ view: user ? 'dashboard' : 'landing' }, '', '/');
      }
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
  }, [user, showLogin, selectedSub, loading, viewFeedbackLog]);

  // Listen for browser Back/Forward events (popstate)
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (!state) return;

      isPopStateChange.current = true;

      if (state.view === 'feedback-log') {
        setViewFeedbackLog(true);
      } else {
        setViewFeedbackLog(false);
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
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [subscriptions]);

  const refreshData = async (userId: string) => {
    try {
      const [accRes, subRes, alertRes, userRes, negRes] = await Promise.all([
        fetch(`/api/plaid/accounts?userId=${userId}`),
        fetch(`/api/subscriptions?userId=${userId}`),
        fetch(`/api/alerts?userId=${userId}`),
        fetch(`/api/auth/current?userId=${encodeURIComponent(userId)}`),
        fetch(`/api/negotiations?userId=${userId}`)
      ]);

      const [accData, subData, alertData, userData, negData] = await Promise.all([
        accRes.json(),
        subRes.json(),
        alertRes.json(),
        userRes.json(),
        negRes.json()
      ]);

      setAccounts(accData.accounts || []);
      setSubscriptions(subData.subscriptions || []);
      setAlerts(alertData.alerts || []);
      setNegotiations(negData.negotiations || []);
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
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <span className="text-xs font-sans text-slate-500 mt-4 tracking-wider uppercase font-semibold">Auditing subscriptions environment...</span>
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
        negotiations={negotiations}
      />

      {/* 2. Plaid Linked Bank Sources */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex justify-between items-center">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 font-sans">Linked Bank Sources</h4>
            <p className="text-[10px] text-slate-400 font-sans mt-0.5">Read-only transaction feeds</p>
          </div>
          
          <button
            onClick={() => setShowPlaid(true)}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-sans font-bold rounded-lg flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
          >
            <Plus className="w-3 h-3" />
            LINK SOURCE
          </button>
        </div>

        {accounts.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl bg-slate-50/50 p-4">
            <span className="text-xl">💳</span>
            <h5 className="text-xs font-bold text-slate-700 mt-2 font-sans uppercase tracking-wider">No Bank Sources Linked</h5>
            <p className="text-[10px] text-slate-400 mt-1 max-w-[240px] mx-auto leading-relaxed">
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
                  className="flex justify-between items-center p-3 bg-slate-50/50 border border-slate-200 rounded-xl"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-sans text-slate-500">🏦</span>
                    <div>
                      <h5 className="text-xs font-bold text-slate-700 font-sans uppercase">{acc.institution_name}</h5>
                      <span className="text-[9px] text-slate-400 font-sans capitalize">{acc.account_type} ••••{acc.last_four}</span>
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
                          className="px-2.5 py-1.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-600 text-[10px] font-sans font-bold rounded-lg cursor-pointer transition-all uppercase shadow-sm"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setDisconnectingId(null)}
                          className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-700 text-[10px] font-sans font-bold rounded-lg cursor-pointer transition-all uppercase"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setDisconnectingId(acc.id)}
                        className="px-2.5 py-1.5 border border-slate-200 hover:border-emerald-300 hover:bg-slate-100 text-slate-500 hover:text-emerald-600 text-[10px] font-sans font-bold rounded-lg cursor-pointer transition-all"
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
          {mobileSim && (
            <AlertsManager 
              alerts={alerts}
              onMarkRead={handleMarkAlertRead}
              onClearAll={handleClearAllAlerts}
              onSelectSubscription={(subId) => {
                const s = subscriptions.find((item) => item.id === subId);
                if (s) setSelectedSub(s);
              }}
            />
          )}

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

  if (viewFeedbackLog) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-16 flex flex-col justify-between">
        <FeedbackLog 
          onGoBack={() => {
            setViewFeedbackLog(false);
          }} 
        />
        <FeedbackButton userEmail={user?.email} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-16">
      
      {/* Main Header / Top Controls */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-40 backdrop-blur-md bg-opacity-95 shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-sans font-extrabold text-xs shadow-sm">
              AUD
            </div>
            <div>
              <h1 className="text-xs font-bold text-slate-800 uppercase tracking-widest font-sans flex items-center gap-1.5">
                BILL AUDITOR
                <span className="text-[9px] bg-emerald-50 border border-emerald-200 text-emerald-600 px-1.5 py-0.5 rounded-md font-sans font-bold uppercase tracking-wider">
                  SUBSCRIPTIONS V1
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 font-sans">Precision Subscription Detection & Audit Copilot</p>
            </div>
          </div>

          {/* Device Simulator and Account Control Bar */}
          <div className="flex items-center gap-3">
            {/* Simulation mode switcher */}
            <div className="hidden sm:flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                onClick={() => setMobileSim(false)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-sans font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  !mobileSim 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
                title="Spacious Desktop Bento Layout"
              >
                <Laptop className="w-3 h-3" />
                DESKTOP
              </button>
              <button
                onClick={() => setMobileSim(true)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-sans font-bold flex items-center gap-1 transition-all cursor-pointer ${
                  mobileSim 
                    ? 'bg-white text-slate-800 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
                title="Mobile Simulator Phone Frame"
              >
                <Smartphone className="w-3 h-3" />
                MOBILE SIM
              </button>
            </div>

            {user && (
              <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 p-1.5 pl-3 rounded-lg shadow-inner">
                {/* Profile/Account Icon Button */}
                <button
                  onClick={() => setShowProfile(true)}
                  className="p-1.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-emerald-600 hover:text-emerald-700 rounded-lg transition-colors cursor-pointer shadow-sm"
                  title="View Profile / Account Details"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                </button>

                <div className="text-right">
                  <div className="text-[10px] font-bold text-slate-700 font-sans truncate max-w-[120px]" title={user.name ? `${user.name} (${user.email})` : user.email}>
                    {user.name || user.email}
                  </div>
                  <button
                    onClick={() => setShowProfile(true)}
                    className="text-[9px] font-bold uppercase text-emerald-600 tracking-wider hover:underline block cursor-pointer font-sans"
                  >
                    TIER: {user.subscription_tier === 'paid' ? 'PRO PAID' : 'STANDARD'}
                  </button>
                </div>
                
                <button
                  onClick={handleLogout}
                  className="p-1.5 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer shadow-sm"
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
            <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 text-center mt-12 space-y-6 relative shadow-md">
              <button 
                onClick={() => setShowLogin(false)}
                className="absolute top-4 left-4 text-[10px] font-sans font-semibold text-emerald-600 hover:text-emerald-700 transition-colors uppercase cursor-pointer flex items-center gap-1"
              >
                &larr; BACK
              </button>
              <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center text-white text-sm font-sans font-bold mx-auto mt-2 shadow-sm">
                AUD
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest font-sans">Bill Auditor</h3>
                <p className="text-[11px] text-slate-400 mt-1 max-w-[280px] mx-auto leading-relaxed font-sans">
                  Log in securely to start auditing your transaction streams, managing AI software sprawl, and generating automated cancellation scripts.
                </p>
              </div>

              <form onSubmit={handleAuth} className="space-y-4">
                <div className="text-left">
                  <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1 font-sans">
                    Auditor / User Email
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="example@gmail.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-sans text-slate-800 focus:outline-none focus:border-emerald-400 focus:bg-white transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white rounded-lg text-xs font-bold font-sans uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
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

              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-[10px] text-slate-500 leading-normal flex items-start gap-1.5 text-left font-sans">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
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
                    <div className="bg-slate-50 flex-1 rounded-[30px] overflow-y-auto overflow-x-hidden p-4 relative no-scrollbar flex flex-col border border-slate-200">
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
                            onNegotiationLogged={() => refreshData(user.id)}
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
                          <div className="bg-white text-slate-700 rounded-2xl p-6 border border-slate-200 text-center space-y-3 relative overflow-hidden shadow-sm">
                            <span className="text-2xl block text-center">📋</span>
                            <h4 className="text-xs font-bold uppercase tracking-wider font-sans text-slate-800">Subscription Details</h4>
                            <p className="text-[11px] text-slate-400 leading-relaxed max-w-[280px] mx-auto font-sans">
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

      {/* Floating Feedback Button */}
      <FeedbackButton userEmail={user?.email} />
    </div>
  );
}
