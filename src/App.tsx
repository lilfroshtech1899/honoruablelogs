import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from './supabase';
import { isAdminSession } from './lib/api';
import LandingPage from './components/LandingPage';
import CustomerDashboard from './components/CustomerDashboard';
import AdminPortal from './components/AdminPortal';

interface NotificationState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function App() {
  const [view, setView] = useState<'landing' | 'dashboard' | 'admin'>('landing');
  const [user, setUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<NotificationState[]>([]);
  const viewRef = useRef(view);
  viewRef.current = view;

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        setView(isAdminSession() ? 'admin' : 'dashboard');
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        setUser(session.user);
        if (viewRef.current === 'landing') {
          setView(isAdminSession() ? 'admin' : 'dashboard');
        }
      } else {
        setUser(null);
        setView('landing');
      }
    });

    return () => { subscription.unsubscribe(); };
  }, []);

  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.random();
    setNotifications((prev) => [...prev, { id, message, type }]);
    setTimeout(() => { setNotifications((prev) => prev.filter((n) => n.id !== id)); }, 4500);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    sessionStorage.clear();
    setUser(null);
    setView('landing');
    showNotification('Logged out.', 'info');
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans selection:bg-gold-500 selection:text-white">
      <AnimatePresence mode="wait">
        {view === 'landing' && (
          <motion.div key="view-landing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <LandingPage
              onAuthSuccess={(authenticatedUser) => { setUser(authenticatedUser); setView('dashboard'); }}
              onStealthAdminTrigger={() => setView('admin')}
              showNotification={showNotification}
            />
          </motion.div>
        )}
        {view === 'dashboard' && user && (
          <motion.div key="view-dashboard" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <CustomerDashboard user={user} onLogout={handleLogout} showNotification={showNotification} />
          </motion.div>
        )}
        {view === 'admin' && (
          <motion.div key="view-admin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <AdminPortal onBackToLanding={() => setView('landing')} showNotification={showNotification} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {notifications.map((toast) => (
            <motion.div key={toast.id} initial={{ opacity: 0, y: 15, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9, y: -5 }} transition={{ duration: 0.25 }}
               className={`pointer-events-auto rounded-lg px-4.5 py-3.5 text-xs font-semibold shadow-lg flex items-center gap-3 border min-w-[280px] max-w-sm break-words ${toast.type === 'success' ? 'bg-white border-emerald-500/30 text-emerald-600' : toast.type === 'error' ? 'bg-white border-rose-500/30 text-rose-600' : 'bg-gray-50 border-gold-500/30 text-gold-600'}`}
            >
              <span>{toast.type === 'success' ? '✓' : toast.type === 'error' ? '𐄂' : 'ℹ'}</span>
              <p className="flex-1 leading-normal">{toast.message}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
