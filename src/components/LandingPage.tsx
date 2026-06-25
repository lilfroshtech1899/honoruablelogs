import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Shield, Globe, TrendingUp, Key, Mail, Lock, User, Terminal } from 'lucide-react';
import * as api from '../lib/api';
import Logo from './Logo';

interface LandingPageProps {
  onAuthSuccess: (user: any) => void;
  onStealthAdminTrigger: () => void;
  showNotification: (msg: string, type: 'success' | 'error' | 'info') => void;
}

const PLATFORMS = [
  { name: 'Facebook', color: '#1877F2', logo: <svg viewBox="0 0 24 24" fill="white" className="h-4 w-4"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg> },
  { name: 'Instagram', color: '#E1306C', logo: <svg viewBox="0 0 24 24" fill="white" className="h-4 w-4"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg> },
  { name: 'X / Twitter', color: '#000000', logo: <svg viewBox="0 0 24 24" fill="white" className="h-4 w-4"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg> },
  { name: 'WhatsApp', color: '#25D366', logo: <svg viewBox="0 0 24 24" fill="white" className="h-4 w-4"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg> },
  { name: 'Telegram', color: '#24A1DE', logo: <svg viewBox="0 0 24 24" fill="white" className="h-4 w-4"><path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg> },
  { name: 'TikTok', color: '#000000', logo: <svg viewBox="0 0 24 24" fill="white" className="h-4 w-4"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg> },
  { name: 'YouTube', color: '#FF0000', logo: <svg viewBox="0 0 24 24" fill="white" className="h-4 w-4"><path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg> },
  { name: 'Discord', color: '#5865F2', logo: <svg viewBox="0 0 24 24" fill="white" className="h-4 w-4"><path d="M20.317 4.369a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028 14.09 14.09 0 001.226-1.994.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg> },
];

export default function LandingPage({ onAuthSuccess, onStealthAdminTrigger, showNotification }: LandingPageProps) {
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');
  const [signinEmail, setSigninEmail] = useState('');
  const [signinPassword, setSigninPassword] = useState('');
  const [signinLoading, setSigninLoading] = useState(false);
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupLoading, setSignupLoading] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signinEmail || !signinPassword) { showNotification('Please fill in all fields.', 'error'); return; }
    setSigninLoading(true);
    try {
      const user = await api.signIn(signinEmail, signinPassword);
      showNotification('Authenticated successfully!', 'success');
      onAuthSuccess(user);
    } catch (err: any) {
      showNotification(err.message || 'Login failed.', 'error');
    } finally { setSigninLoading(false); }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupEmail || !signupPassword || !signupName) { showNotification('Please fill in all fields.', 'error'); return; }
    setSignupLoading(true);
    try {
      const user = await api.signUp(signupEmail, signupPassword, signupName);
      showNotification('Account created! Welcome.', 'success');
      onAuthSuccess(user);
    } catch (err: any) {
      showNotification(err.message || 'Registration failed.', 'error');
    } finally { setSignupLoading(false); }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-white text-gray-900">
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/92 px-4 py-4 backdrop-blur-xl md:px-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo />
            <button onClick={onStealthAdminTrigger} className="ml-2 rounded border border-gray-200 bg-transparent px-1.5 py-0.5 text-[9px] font-black text-gray-400 hover:border-gold-500 hover:text-gold-500 transition-all cursor-pointer" title="Admin Panel v2">AP</button>
          </div>
          <button onClick={() => document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' })} className="inline-flex cursor-pointer text-xs font-bold uppercase tracking-wider rounded border border-gold-600 px-5 py-2.5 text-gold-500 transition-all duration-300 hover:bg-gold-600 hover:text-white hover:shadow-lg hover:shadow-gold-600/20 active:scale-95">Get Access</button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 pt-24 pb-16 md:px-10 lg:pt-32">
        <div className="flex flex-col items-center text-center">
          <motion.h1 initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-4xl font-extrabold leading-tight tracking-tight text-gray-900 md:text-5xl lg:text-6xl max-w-4xl">
            The Premiere <br /><span className="bg-gradient-to-r from-gold-600 via-gold-700 to-sky-400 bg-clip-text text-transparent">Asset Clearinghouse</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.5 }} className="mt-6 text-base font-semibold text-gold-600 md:text-lg">Honorable Logs Marketplace — trusted by the industry's leading operators.</motion.p>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 0.5 }} className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-500">The ultimate, secure destination to buy premium social logs, high-anonymity VPN nodes, and targeted social media boosting assets.</motion.p>
        </div>

        <div className="mt-16">
          <p className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-6">Supported Platforms</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {PLATFORMS.map((p) => (
              <div key={p.name} className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold transition-all hover:scale-105 hover:shadow-lg cursor-default" style={{ borderColor: p.color, borderWidth: '1.5px' }}>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg shadow-sm" style={{ backgroundColor: p.color }}>
                  {p.logo}
                </div>
                <span className="text-gray-700 font-semibold">{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 md:px-10">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            { icon: <Terminal className="h-5 w-5" />, title: 'Social Logs', desc: 'Verified, high-quality historical profiles across all major networks. Rigorously validated for session stability.', tag: 'Premium Data' },
            { icon: <Globe className="h-5 w-5" />, title: 'VPN Assets', desc: 'Secure, elite residential routing paths and high-anonymity localized network nodes. Guaranteed privacy.', tag: 'Elite Routing' },
            { icon: <TrendingUp className="h-5 w-5" />, title: 'Social Boosting', desc: 'Direct high-velocity profile boosters, targeted engagement counters, and organic outreach accelerator templates.', tag: 'Rapid Scaling' },
          ].map((card, i) => (
            <div key={i} className="group rounded-xl border border-gray-200 bg-gray-50 p-8 transition-all hover:border-gold-600 hover:shadow-lg hover:shadow-gold-600/5">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-gold-600/10 text-gold-500 text-xl font-bold mb-6 group-hover:bg-gold-600 group-hover:text-white transition-all">{card.icon}</span>
              <h3 className="text-lg font-bold text-gray-900 tracking-tight">{card.title}</h3>
              <p className="mt-3 text-xs leading-relaxed text-gray-500">{card.desc}</p>
              <span className="inline-block mt-6 rounded-full border border-gold-600/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-gold-500">{card.tag}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="auth-section" className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-2xl">
          <div className="flex border-b border-gray-200 mb-8">
            <button onClick={() => setActiveTab('signin')} className={`flex-1 cursor-pointer text-center text-xs font-bold uppercase tracking-wider py-3.5 border-b-2 transition-all ${activeTab === 'signin' ? 'border-gold-600 text-gold-500 font-extrabold' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>Sign In</button>
            <button onClick={() => setActiveTab('signup')} className={`flex-1 cursor-pointer text-center text-xs font-bold uppercase tracking-wider py-3.5 border-b-2 transition-all ${activeTab === 'signup' ? 'border-gold-600 text-gold-500 font-extrabold' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>Sign Up</button>
          </div>
          <div className="min-h-[290px]">
            {activeTab === 'signin' ? (
              <motion.form key="signin-form" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} onSubmit={handleSignIn} className="space-y-5">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Email</label>
                  <div className="relative"><Mail className="absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                    <input type="email" value={signinEmail} onChange={(e) => setSigninEmail(e.target.value)} placeholder="you@domain.com" required className="w-full rounded-lg border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-xs font-medium text-gray-900 transition-all placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500" />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">Password</label>
                  <div className="relative"><Lock className="absolute left-3 top-3.5 h-4 w-4 text-gray-400" />
                    <input type="password" value={signinPassword} onChange={(e) => setSigninPassword(e.target.value)} placeholder="••••••••" required className="w-full rounded-lg border border-gray-200 bg-gray-50 py-3 pl-10 pr-4 text-xs font-medium text-gray-900 transition-all placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500" />
                  </div>
                </div>
                <button type="submit" disabled={signinLoading} className="w-full inline-flex cursor-pointer items-center justify-center rounded-lg bg-gradient-to-r from-gold-600 to-gold-500 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-all hover:brightness-110 active:scale-98 disabled:opacity-50">
                  {signinLoading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Gain Access'}
                </button>
              </motion.form>
            ) : (
              <motion.form key="signup-form" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} onSubmit={handleSignUp} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1.5">Full Name</label>
                  <div className="relative"><User className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input type="text" value={signupName} onChange={(e) => setSignupName(e.target.value)} placeholder="John Doe" required className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-xs font-medium text-gray-900 transition-all placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500" />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1.5">Email</label>
                  <div className="relative"><Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input type="email" value={signupEmail} onChange={(e) => setSignupEmail(e.target.value)} placeholder="you@domain.com" required className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-xs font-medium text-gray-900 transition-all placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500" />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-1.5">Password</label>
                  <div className="relative"><Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input type="password" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} placeholder="Min 8 characters" required minLength={8} className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-xs font-medium text-gray-900 transition-all placeholder-gray-400 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500" />
                  </div>
                </div>
                <button type="submit" disabled={signupLoading} className="w-full inline-flex cursor-pointer items-center justify-center rounded-lg bg-gradient-to-r from-gold-600 to-gold-500 py-3 text-xs font-bold uppercase tracking-wider text-white transition-all hover:brightness-110 active:scale-98 disabled:opacity-50">
                  {signupLoading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Create Account'}
                </button>
              </motion.form>
            )}
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-200 py-10 text-center text-xs text-gray-400">
        <div className="mx-auto max-w-7xl px-4"><p className="font-semibold tracking-wider">&copy; 2026 Honorable Logs Marketplace. Clearances Logged.</p></div>
      </footer>
    </div>
  );
}
