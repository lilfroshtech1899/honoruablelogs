import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Briefcase, PlusCircle, ShieldAlert, Key, HelpCircle, LogOut, Copy, RefreshCw,
  Menu, X, Landmark, FileText, Send, User, ChevronRight, CheckCircle, ExternalLink,
  MessageSquare, Sliders, Smartphone, Lock, Eye, EyeOff, ShoppingCart, Package,
  Activity, TrendingUp, Bell, Plus, Trash2,
} from 'lucide-react';
import { supabase, subscribeToTableChanges } from '../supabase';
import type { DigitalListing, Transaction, SupportDispute, Profile, BoostRequest, PurchaseLog, Notification, Order } from '../types';
import * as api from '../lib/api';
import Logo from './Logo';
import PaystackCheckout from './PaystackCheckout';

interface CustomerDashboardProps {
  user: any;
  onLogout: () => void;
  showNotification: (msg: string, type: 'success' | 'error' | 'info') => void;
}

type DashboardTab = 'workspace' | 'boost' | 'purchase' | 'locker' | 'history' | 'support';

const SHOP_CATEGORIES = [
  {
    id: 'facebook', name: 'Facebook Logs',
    color: '#1877F2',
    logo: <svg viewBox="0 0 24 24" fill="white" className="h-8 w-8"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>,
    desc: 'Aged Facebook profiles with email verified access and active session history.'
  },
  {
    id: 'instagram', name: 'Instagram Logs',
    color: '#E1306C',
    logo: <svg viewBox="0 0 24 24" fill="white" className="h-8 w-8"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>,
    desc: 'High-engagement Instagram accounts with rich media history and followers.'
  },
  {
    id: 'tiktok', name: 'TikTok Logs',
    color: '#000000',
    logo: <svg viewBox="0 0 24 24" fill="white" className="h-8 w-8"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>,
    desc: 'Trending TikTok profiles with verified status and content history.'
  },
  {
    id: 'vpn', name: 'VPN Logs',
    color: '#10b981',
    logo: <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-8 w-8"><path d="M12 22s-8-4.5-8-11.8A8 8 0 0112 2a8 8 0 018 8.2c0 7.3-8 11.8-8 11.8z"/><circle cx="12" cy="10" r="3"/></svg>,
    desc: 'Residential VPN nodes with dedicated IPs and unlimited bandwidth.'
  },
];

export default function CustomerDashboard({ user, onLogout, showNotification }: CustomerDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('workspace');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [listings, setListings] = useState<DigitalListing[]>([]);
  const [purchasedLogs, setPurchasedLogs] = useState<PurchaseLog[]>([]);
  const [boostRequests, setBoostRequests] = useState<BoostRequest[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const processedFundingRef = useRef<Set<number>>(
    new Set(JSON.parse(localStorage.getItem('funding_credited') || '[]'))
  );

  function extractVault(log: PurchaseLog) {
    let fallback: Record<string, any> = {};
    try {
      const parsed = JSON.parse(log.additional_details || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) fallback = parsed;
    } catch {}
    return {
      recovery_email: log.recovery_email || fallback.recovery_email,
      recovery_password: log.recovery_password || fallback.recovery_password,
      backup_codes: log.backup_codes || fallback.backup_codes,
      token_strings: log.token_strings || fallback.token_strings,
      cookie_payloads: log.cookie_payloads || fallback.cookie_payloads,
      session_data: log.session_data || fallback.session_data,
      private_links: log.private_links || fallback.private_links,
      notes: fallback.notes || (typeof log.additional_details === 'string' && !log.additional_details.startsWith('{')
        ? log.additional_details : ''),
    };
  }

  // Form states
  const [boostUrl, setBoostUrl] = useState('');
  const [boostPlatform, setBoostPlatform] = useState('');
  const [boostLikes, setBoostLikes] = useState('');
  const [boostFollowers, setBoostFollowers] = useState('');
  const [boostNotes, setBoostNotes] = useState('');
  const [boostSubmitting, setBoostSubmitting] = useState(false);

  const [fundAmount, setFundAmount] = useState('');
  const [fundSubmitting, setFundSubmitting] = useState(false);

  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketSubmitting, setTicketSubmitting] = useState(false);

  const [searchLogsQuery, setSearchLogsQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [revealedCreds, setRevealedCreds] = useState<{ [key: string]: boolean }>({});
  const [showRecentOrders, setShowRecentOrders] = useState(true);
  const [cart, setCart] = useState<DigitalListing[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    fetchProfile();
    fetchTransactions();
    fetchListings();
    fetchPurchases();
    fetchBoostRequests();
    fetchOrders();
    fetchNotifications();

    const unsubs: (() => void)[] = [
      subscribeToTableChanges('digital_listings', () => fetchListings()),
      subscribeToTableChanges('profiles', () => fetchProfile()),
      subscribeToTableChanges('transactions', () => fetchTransactions()),
      subscribeToTableChanges('purchases', () => fetchPurchases()),
      subscribeToTableChanges('notifications', () => fetchNotifications()),
    ];
    return () => unsubs.forEach(fn => fn());
  }, []);

  useEffect(() => {
    if (!profile || transactions.length === 0) return;
    const toCredit = transactions.filter(
      tx => tx.status === 'approved'
        && tx.description?.includes('Funding')
        && tx.amount > 0
        && !processedFundingRef.current.has(tx.id)
    );
    if (toCredit.length === 0) return;
    const total = toCredit.reduce((s, tx) => s + tx.amount, 0);
    (async () => {
      const newBal = (profile.wallet_balance || 0) + total;
      const { error } = await supabase
        .from('profiles')
        .update({ wallet_balance: newBal, updated_at: new Date().toISOString() })
        .eq('id', user.id);
      if (!error) {
        setProfile(prev => prev ? { ...prev, wallet_balance: newBal } : prev);
        toCredit.forEach(tx => processedFundingRef.current.add(tx.id));
        localStorage.setItem('funding_credited', JSON.stringify([...processedFundingRef.current]));
        showNotification(`Wallet credited with NGN ${total.toLocaleString()}`, 'success');
      }
    })();
  }, [transactions, profile]);

  const fetchProfile = async () => {
    try {
      const p = await api.fetchProfile(user.id);
      if (p) setProfile(p);
      else {
        await api.createProfile({ id: user.id, email: user.email, full_name: user.user_metadata?.full_name || 'Client', wallet_balance: 0, is_banned: false });
        setProfile({ id: user.id, email: user.email, full_name: user.user_metadata?.full_name || 'Client', wallet_balance: 0, is_banned: false });
      }
    } catch {}
  };

  const fetchTransactions = async () => {
    try { setTransactions(await api.fetchUserTransactions(user.id)); } catch {}
  };

  const fetchListings = async () => {
    try { setListings(await api.fetchPublishedListings()); } catch {}
  };

  const fetchPurchases = async () => {
    setLoading(true);
    try { setPurchasedLogs(await api.fetchUserPurchases(user.id)); } catch {}
    finally { setLoading(false); }
  };

  const fetchBoostRequests = async () => {
    try {
      const { data, error } = await supabase.from('boost_requests').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      if (!error) setBoostRequests(data || []);
    } catch {}
  };

  const fetchOrders = async () => {
    try { setOrders(await api.fetchUserOrders(user.id)); } catch {}
  };

  const fetchNotifications = async () => {
    try { setNotifications(await api.fetchUserNotifications(user.id)); } catch {}
  };

  const handleSupportTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketMessage.trim()) { showNotification('Please enter a message.', 'error'); return; }
    setTicketSubmitting(true);
    try {
      await api.createSupportTicket(user.id, user.email, ticketMessage);
      showNotification('Ticket submitted.', 'success');
      setTicketMessage('');
    } catch (err: any) { showNotification(err.message || 'Failed.', 'error'); }
    finally { setTicketSubmitting(false); }
  };

  const handleBoostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boostUrl || !boostPlatform) { showNotification('URL and Platform required.', 'error'); return; }
    setBoostSubmitting(true);
    try {
      await api.createBoostRequest({ user_id: user.id, email: user.email, account_url: boostUrl, social_media: boostPlatform, likes: parseInt(boostLikes) || 0, followers: parseInt(boostFollowers) || 0, additional_notes: boostNotes || null });
      showNotification('Boost request submitted.', 'success');
      setBoostUrl(''); setBoostPlatform(''); setBoostLikes(''); setBoostFollowers(''); setBoostNotes('');
      fetchBoostRequests();
    } catch (err: any) { showNotification(err.message || 'Failed.', 'error'); }
    finally { setBoostSubmitting(false); }
  };

  const handleFundingSuccess = async (response: any) => {
    const amountVal = parseFloat(fundAmount);
    if (isNaN(amountVal) || amountVal < 100) { showNotification('Invalid amount.', 'error'); return; }
    setFundSubmitting(true);
    const reference = response?.reference;
    try {
      const edgeUrl = `${(import.meta as any).env?.VITE_SUPABASE_URL || 'https://nxwkwkjykyvhnkhblshn.supabase.co'}/functions/v1/verify-payment`;
      const res = await fetch(edgeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token || ''}` },
        body: JSON.stringify({ reference, email: user.email, amountDeposited: amountVal, isCartCheckout: false }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification(`Wallet credited with NGN ${data.amount_added.toLocaleString()}!`, 'success');
        setFundAmount('');
        fetchProfile();
        fetchTransactions();
      } else {
        throw new Error(data.error || 'Verification failed');
      }
    } catch (err: any) {
      try {
        await api.requestFunding(user.id, user.email, amountVal);
        showNotification('Payment recorded. Wallet will be credited once verified.', 'success');
        setFundAmount('');
        fetchTransactions();
      } catch { showNotification(err.message || 'Funding failed.', 'error'); }
    }
    finally { setFundSubmitting(false); }
  };

  const handleFundingClose = () => {
    showNotification('Payment cancelled.', 'info');
  };

  const processPaystackDeliveries = async (items: DigitalListing[]) => {
    let successCount = 0;
    for (const item of items) {
      try {
        showNotification(`Processing "${item.title}"...`, 'info');
        const now = new Date().toISOString();
        const orderNumber = `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const { data: order, error: orderError } = await supabase.from('orders').insert({
          order_number: orderNumber, user_id: user.id, email: user.email || '',
          status: 'paid', total_amount: item.price, payment_method: 'paystack',
          paid_at: now, created_at: now, updated_at: now,
        }).select().single();
        if (orderError) throw orderError;

        await supabase.from('order_items').insert({
          order_id: order.id, listing_id: item.id,
          title: item.title, platform: item.platform, price: item.price,
          quantity: 1, created_at: now,
        });

        await supabase.from('transactions').insert({
          user_id: user.id, email: user.email || '',
          amount: item.price, description: `Paystack Purchase: ${item.title}`,
          status: 'approved', listing_id: item.id,
          reference: `TX-${item.id}-${Math.floor(100000 + Math.random() * 900000)}`,
          created_at: now, updated_at: now,
        });

        const purchaseBase = {
          user_id: user.id, listing_id: item.id, order_id: order.id, order_number: orderNumber,
          title: item.title, category: item.platform || 'Uncategorized',
          price: item.price, status: 'delivered',
          email_credential: item.account_username || 'n/a',
          password_credential: item.account_password || 'n/a',
          additional_details: item.secret_notes || item.description || '',
          purchased_at: now,
        };
        await supabase.from('purchases').insert(purchaseBase);

        const newSold = (item.sold_count || 0) + 1;
        const remaining = Math.max(0, (item.stock || 1) - newSold);
        await supabase.from('digital_listings').update({
          listing_status: remaining === 0 ? 'sold' : 'available',
          sold_count: newSold, updated_at: now,
        }).eq('id', item.id);

        const { data: inv } = await supabase.from('inventory').select('available_stock').eq('listing_id', item.id).maybeSingle();
        if (inv) {
          await supabase.from('inventory').update({
            available_stock: Math.max(0, inv.available_stock - 1), updated_at: now,
          }).eq('listing_id', item.id);
        }

        successCount++;
      } catch (err: any) {
        showNotification(`"${item.title}" failed: ${err.message || 'Error'}`, 'error');
        break;
      }
    }
    if (successCount > 0) {
      showNotification(`${successCount} item(s) purchased! Check your Locker.`, 'success');
      setCart([]);
      fetchPurchases();
      fetchListings();
    }
  };

  const handleCartPaystackSuccess = (response: any) => {
    processPaystackDeliveries(cart);
  };

  const handleCartPaystackClose = () => {
    showNotification('Payment cancelled.', 'info');
  };

  const handleBuyListing = async (listing: DigitalListing) => {
    if (!profile) { showNotification('Profile not loaded.', 'error'); return; }
    if (profile.wallet_balance < listing.price) { showNotification(`Insufficient balance. Need NGN ${listing.price.toLocaleString()}.`, 'error'); return; }
    if (!window.confirm(`Buy "${listing.title}" for NGN ${listing.price.toLocaleString()}?`)) return;
    try {
      showNotification('Processing purchase...', 'info');
      await api.buyListing(user, listing, profile);
      showNotification('Purchase completed! Check your Locker.', 'success');
      setProfile({ ...profile, wallet_balance: profile.wallet_balance - listing.price });
      fetchPurchases();
      fetchListings();
    } catch (err: any) {
      showNotification(err.message || 'Purchase failed.', 'error');
      fetchProfile();
    }
  };

  const addToCart = (listing: DigitalListing) => {
    setCart(prev => [...prev, listing]);
    showNotification(`"${listing.title}" added to cart.`, 'success');
  };

  const removeFromCart = (listingId: number) => {
    setCart(prev => {
      const idx = prev.findIndex(item => item.id === listingId);
      if (idx === -1) return prev;
      const updated = [...prev];
      updated.splice(idx, 1);
      return updated;
    });
    showNotification('Item removed from cart.', 'info');
  };

  const clearCart = () => {
    setCart([]);
    showNotification('Cart cleared.', 'info');
  };

  const handleCartCheckout = async () => {
    if (!profile) { showNotification('Profile not loaded.', 'error'); return; }
    if (cart.length === 0) { showNotification('Cart is empty.', 'error'); return; }

    const totalPrice = cart.reduce((sum, item) => sum + item.price, 0);
    if (profile.wallet_balance < totalPrice) {
      showNotification(`Insufficient balance. Need NGN ${totalPrice.toLocaleString()}.`, 'error');
      return;
    }

    if (!window.confirm(`Checkout ${cart.length} item(s) for NGN ${totalPrice.toLocaleString()}?`)) return;

    let successCount = 0;
    for (const item of cart) {
      try {
        showNotification(`Processing "${item.title}"...`, 'info');
        await api.buyListing(user, item, profile);
        profile.wallet_balance -= item.price;
        successCount++;
      } catch (err: any) {
        showNotification(`"${item.title}" failed: ${err.message || 'Purchase error'}`, 'error');
        break;
      }
    }

    if (successCount > 0) {
      showNotification(`${successCount} item(s) purchased! Check your Locker.`, 'success');
      setCart([]);
      fetchPurchases();
      fetchListings();
      fetchProfile();
    }
  };

  const copyToClipboard = (text: string) => { navigator.clipboard.writeText(text); showNotification('Copied!', 'success'); };
  const toggleCredentialReveal = (id: string) => setRevealedCreds(prev => ({ ...prev, [id]: !prev[id] }));

  const platformFiltered = selectedPlatform
    ? listings.filter(l => l.platform.toLowerCase() === selectedPlatform.toLowerCase())
    : listings;
  const filteredListings = platformFiltered.filter(l => {
    const q = searchLogsQuery.toLowerCase();
    return (l.title.toLowerCase().includes(q) || (l.description || '').toLowerCase().includes(q) || l.platform.toLowerCase().includes(q)) &&
      (categoryFilter === 'all' || l.platform.toLowerCase() === categoryFilter.toLowerCase());
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const platformStats = useMemo(() => {
    const stats: Record<string, { count: number; totalValue: number }> = {};
    for (const cat of SHOP_CATEGORIES) {
      const catListings = listings.filter(
        l => l.platform.toLowerCase() === cat.id
      );
      stats[cat.id] = {
        count: catListings.length,
        totalValue: catListings.reduce(
          (sum, l) => sum + (l.price * ((l.stock || 1) - (l.sold_count || 0))),
          0
        ),
      };
    }
    return stats;
  }, [listings]);

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col md:flex-row">
      <div className="md:hidden py-4 px-4 bg-white border-b border-gray-200 flex items-center justify-between sticky top-0 z-30">
        <Logo />
        <div className="flex items-center gap-2">
          {unreadCount > 0 && <span className="h-2 w-2 rounded-full bg-red-500"></span>}
          <button onClick={() => setCartOpen(true)} className="relative p-2 border border-gray-300 rounded text-gold-500 hover:border-gold-600 transition-all">
            <ShoppingCart className="h-5 w-5" />
            {cart.length > 0 && <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-gold-600 text-white text-[8px] font-black flex items-center justify-center">{cart.length}</span>}
          </button>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 border border-gray-300 rounded text-gold-500 hover:border-gold-600 transition-all">
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <aside className={`w-[260px] bg-gray-50 border-r border-gray-200 flex flex-col shrink-0 z-40 fixed inset-y-0 left-0 transition-transform duration-300 md:static md:translate-x-0 ${sidebarOpen ? 'translate-x-0 pt-20 md:pt-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="p-6 border-b border-gray-200 hidden md:block"><Logo /></div>
        <div className="p-4 bg-gray-100 border-b border-gray-200/60 text-center flex flex-col items-center gap-1.5">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-gold-500">CLIENT</span>
          <span className="text-[13px] font-bold text-gray-900 max-w-full truncate">{profile?.full_name || user.email}</span>
        </div>
        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          <div className="text-[9px] font-black uppercase text-gray-400 tracking-wider px-3 mb-2">WORKSPACE</div>
          {(['workspace', 'boost', 'purchase', 'locker', 'history', 'support'] as DashboardTab[]).map(tab => (
            <button key={tab} onClick={() => { setActiveTab(tab); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === tab ? 'bg-gold-500/10 text-gold-500 border-l-2 border-gold-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gold-600'
              }`}
            >
              {tab === 'workspace' && <Sliders className="h-4 w-4" />}
              {tab === 'boost' && <Smartphone className="h-4 w-4" />}
              {tab === 'purchase' && <Briefcase className="h-4 w-4" />}
              {tab === 'locker' && <Key className="h-4 w-4" />}
              {tab === 'history' && <FileText className="h-4 w-4" />}
              {tab === 'support' && <HelpCircle className="h-4 w-4" />}
              {tab === 'workspace' ? 'Dashboard' : tab === 'boost' ? 'Boost' : tab === 'purchase' ? 'Shop' : tab === 'locker' ? 'Locker' : tab === 'history' ? 'Ledger' : 'Support'}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-200 bg-white/90 shrink-0">
          <button onClick={onLogout} className="w-full flex items-center justify-center gap-2 cursor-pointer bg-transparent border border-red-500/20 py-2.5 text-xs font-bold uppercase tracking-wider text-red-400 rounded-lg hover:bg-red-500/10 transition-all active:scale-95">
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </aside>

      {sidebarOpen && <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-30 md:hidden"></div>}

      <main className="flex-1 p-6 md:p-10 max-w-7xl overflow-x-hidden">
        <section className="relative rounded-xl border border-gray-200 bg-white p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 mb-10 overflow-hidden">
          <div className="absolute top-0 right-0 h-40 w-40 bg-gold-600/5 rounded-full blur-3xl pointer-events-none"></div>
          <div className="text-center md:text-left">
            <span className="text-[10px] font-black uppercase tracking-widest text-gold-500">WALLET</span>
            <p className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 mt-1">
              NGN <span className="bg-gradient-to-r from-gold-600 to-gold-700 bg-clip-text text-transparent">{(profile?.wallet_balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center">
            <input type="number" value={fundAmount} onChange={(e) => setFundAmount(e.target.value)} placeholder="Amount NGN" className="rounded bg-gray-50 border border-gray-200 px-3 py-2 text-xs font-medium text-gray-900 max-w-[150px] placeholder-gray-400 focus:outline-none focus:border-gold-500" />
            <PaystackCheckout
              email={user.email}
              amount={parseFloat(fundAmount) || 0}
              onSuccess={handleFundingSuccess}
              onClose={handleFundingClose}
              disabled={!fundAmount || fundSubmitting}
              className="cursor-pointer font-bold uppercase tracking-wider rounded bg-gold-600 hover:bg-gold-700 text-white px-4 py-2 text-xs transition-all active:scale-95 disabled:opacity-50"
            >
              {fundSubmitting ? '...' : 'Fund'}
            </PaystackCheckout>
          </div>
        </section>

        <div className="transition-all duration-300">
          {activeTab === 'workspace' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <div className="flex items-center gap-3"><Sliders className="h-5 w-5 text-gold-500" /><h2 className="text-md font-bold uppercase tracking-widest text-gray-800">Dashboard</h2></div>

              {unreadCount > 0 && (
                <div className="p-4 bg-gold-500/5 border border-gold-500/20 rounded-xl flex items-center gap-3">
                  <Bell className="h-5 w-5 text-gold-500" />
                  <div>
                    <p className="text-xs font-bold text-gold-500">{unreadCount} unread notification{unreadCount > 1 ? 's' : ''}</p>
                    <p className="text-[10px] text-gray-400">Check your notifications for updates.</p>
                  </div>
                  <button onClick={fetchNotifications} className="ml-auto px-3 py-1 rounded bg-gold-600/10 border border-gold-600/30 text-gold-500 text-[10px] font-bold cursor-pointer hover:bg-gold-600 hover:text-white transition-all">
                    <RefreshCw className="h-3 w-3" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div onClick={() => setActiveTab('purchase')} className="cursor-pointer group p-6 rounded-xl border border-gray-200 bg-white hover:border-gold-600 transition-all flex flex-col gap-4">
                  <span className="text-gold-500 text-xl font-bold bg-gold-500/10 h-10 w-10 flex items-center justify-center rounded">🛒</span>
                  <div><h4 className="font-bold text-gray-900 uppercase text-xs tracking-wider">Shop Logs</h4><p className="text-[11px] text-gray-400 leading-normal mt-1">Browse available credentials.</p></div>
                </div>
                <div onClick={() => setActiveTab('boost')} className="cursor-pointer group p-6 rounded-xl border border-gray-200 bg-white hover:border-gold-600 transition-all flex flex-col gap-4">
                  <span className="text-gold-500 text-xl font-bold bg-gold-500/10 h-10 w-10 flex items-center justify-center rounded">🚀</span>
                  <div><h4 className="font-bold text-gray-900 uppercase text-xs tracking-wider">Boost Profile</h4><p className="text-[11px] text-gray-400 leading-normal mt-1">Request engagement boosting.</p></div>
                </div>
                <div onClick={() => setActiveTab('locker')} className="cursor-pointer group p-6 rounded-xl border border-gray-200 bg-white hover:border-gold-600 transition-all flex flex-col gap-4">
                  <span className="text-gold-500 text-xl font-bold bg-gold-500/10 h-10 w-10 flex items-center justify-center rounded">🔑</span>
                  <div><h4 className="font-bold text-gray-900 uppercase text-xs tracking-wider">My Locker</h4><p className="text-[11px] text-gray-400 leading-normal mt-1">View purchased credentials.</p></div>
                </div>
              </div>

              {orders.length > 0 && showRecentOrders && (
                <div className="p-6 rounded-xl border border-gray-200 bg-white space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-gold-500">Recent Orders</h3>
                    <button onClick={() => setShowRecentOrders(false)} className="text-[9px] text-gray-400 hover:text-gray-900 uppercase tracking-wider cursor-pointer">Clear</button>
                  </div>
                  <div className="space-y-3">
                    {orders.slice(0, 5).map(o => (
                      <div key={o.id} className="flex items-center justify-between p-3 bg-gray-100 rounded border border-gray-200">
                        <div><span className="text-gray-900 font-bold text-xs">{o.order_number}</span><span className="text-gray-400 text-[10px] ml-2">₦{o.total_amount.toLocaleString()}</span></div>
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${o.status === 'completed' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : o.status === 'paid' ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' : o.status === 'cancelled' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'}`}>{o.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-6 rounded-xl border border-gray-200 bg-white space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-widest text-gold-500">Community</h3>
                <div className="flex flex-wrap gap-4">
                  <a href="https://wa.me/message/7VFKUGB2H5RIG1" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-3 bg-green-600/10 border border-green-600/30 rounded-lg text-xs font-semibold uppercase tracking-wider text-green-400 hover:bg-green-600/20 transition-all">💬 WhatsApp Line</a>
                  <a href="https://chat.whatsapp.com/HUU2EUbwvIrF50G1sBDXBG" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-3 bg-zinc-800/60 border border-zinc-700/30 rounded-lg text-xs font-semibold uppercase tracking-wider text-gray-900 hover:bg-zinc-700/60 transition-all">👥 WhatsApp Group</a>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'boost' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-2xl bg-white p-8 rounded-xl border border-gray-300/80">
              <h2 className="text-sm font-bold uppercase tracking-widest text-gold-500 mb-2">Request Social Boost</h2>
              <p className="text-[10px] text-gray-400 uppercase mb-6">Submit your profile for engagement targeting</p>
              <form onSubmit={handleBoostRequest} className="space-y-4 text-xs font-semibold">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><label className="block uppercase text-[10px] tracking-wider text-gray-500 mb-2">Profile URL *</label><input type="url" value={boostUrl} onChange={(e) => setBoostUrl(e.target.value)} required className="w-full rounded bg-gray-50 border border-gray-200 py-3 px-4 text-xs font-medium text-gray-900 focus:outline-none focus:border-gold-500" /></div>
                  <div><label className="block uppercase text-[10px] tracking-wider text-gray-500 mb-2">Platform *</label>
                    <select value={boostPlatform} onChange={(e) => setBoostPlatform(e.target.value)} required className="w-full rounded bg-gray-50 border border-gray-200 py-3 px-4 text-xs font-semibold text-gray-600 focus:outline-none focus:border-gold-500">
                      <option value="">Select</option>
                      <option value="Facebook">Facebook</option><option value="Instagram">Instagram</option><option value="TikTok">TikTok</option><option value="YouTube">YouTube</option><option value="Twitter / X">Twitter / X</option><option value="Telegram">Telegram</option><option value="Discord">Discord</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div><label className="block uppercase text-[10px] tracking-wider text-gray-500 mb-2">Likes</label><input type="number" value={boostLikes} onChange={(e) => setBoostLikes(e.target.value)} className="w-full rounded bg-gray-50 border border-gray-200 py-3 px-4 text-xs font-medium text-gray-900 focus:outline-none focus:border-gold-500" /></div>
                  <div><label className="block uppercase text-[10px] tracking-wider text-gray-500 mb-2">Followers</label><input type="number" value={boostFollowers} onChange={(e) => setBoostFollowers(e.target.value)} className="w-full rounded bg-gray-50 border border-gray-200 py-3 px-4 text-xs font-medium text-gray-900 focus:outline-none focus:border-gold-500" /></div>
                </div>
                <div><label className="block uppercase text-[10px] tracking-wider text-gray-500 mb-2">Notes</label><textarea value={boostNotes} onChange={(e) => setBoostNotes(e.target.value)} rows={4} className="w-full rounded bg-gray-50 border border-gray-200 py-3 px-4 text-xs font-medium text-gray-900 focus:outline-none focus:border-gold-500 resize-none font-sans" /></div>
                <button type="submit" disabled={boostSubmitting} className="w-full inline-flex cursor-pointer items-center justify-center rounded bg-gold-600 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-all hover:brightness-110 active:scale-95 disabled:opacity-50">{boostSubmitting ? 'Submitting...' : 'Submit Boost Request'}</button>
              </form>
              {boostRequests.length > 0 && (
                <div className="mt-8 space-y-3">
                  <h3 className="text-xs font-bold uppercase text-gray-500">Your Requests</h3>
                  {boostRequests.map(br => (
                    <div key={br.id} className="p-4 bg-gray-100 border border-gray-200 rounded-lg text-xs flex items-center justify-between">
                      <div><span className="text-gray-900 font-bold">{br.social_media}</span><span className="text-gray-400 ml-2">{br.account_url}</span></div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${br.status === 'Pending' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' : br.status === 'Approved' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>{br.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'purchase' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              {selectedPlatform ? (
                <>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button onClick={() => { setSelectedPlatform(null); setSearchLogsQuery(''); setCategoryFilter('all'); }} className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-500 transition-all hover:border-gold-500 hover:text-gold-500 cursor-pointer">
                        ← Back
                      </button>
                      <h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">
                        {SHOP_CATEGORIES.find(c => c.id === selectedPlatform)?.name || selectedPlatform}
                      </h2>
                    </div>
                    <div className="flex gap-3">
                      <input type="text" value={searchLogsQuery} onChange={(e) => setSearchLogsQuery(e.target.value)} placeholder="Search..." className="rounded bg-white border border-gray-200 px-3 py-2 text-xs font-medium text-gray-900 placeholder-gray-400 focus:outline-none focus:border-gold-500" />
                      <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded bg-white border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-500 focus:outline-none">
                        <option value="all">All</option>
                        <option value="facebook">Facebook</option><option value="instagram">Instagram</option><option value="tiktok">TikTok</option><option value="vpn">VPN</option>
                      </select>
                    </div>
                  </div>
                  {filteredListings.length === 0 ? (
                    <div className="text-center p-12 border border-dashed border-gray-200 rounded-xl"><p className="text-gray-400 text-xs">No listings available for this platform.</p></div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredListings.map((listing) => (
                        <div key={listing.id} className="relative block bg-white border border-gray-200 rounded-xl hover:border-gold-600 transition-all p-6 text-xs flex flex-col gap-4">
                          <div className="h-28 rounded bg-gray-100 border border-gray-200/60 flex items-center justify-center select-none">
                            {(() => {
                              const cat = SHOP_CATEGORIES.find(c => c.id === listing.platform.toLowerCase());
                              return cat ? (
                                <div className="flex h-14 w-14 items-center justify-center rounded-xl shadow-sm" style={{ backgroundColor: cat.color }}>
                                  {React.cloneElement(cat.logo, { className: 'h-7 w-7' } as any)}
                                </div>
                              ) : <span className="text-3xl">📦</span>;
                            })()}
                          </div>
                          <span className="text-[9px] uppercase tracking-wider text-gold-500 font-bold bg-gold-500/10 px-2 py-0.5 rounded self-start">{listing.platform}</span>
                          <div>
                            <h4 className="font-extrabold text-gray-900 text-sm tracking-tight truncate">{listing.title}</h4>
                            <p className="text-gray-400 leading-relaxed text-[11px] mt-1.5 h-12 overflow-hidden text-ellipsis line-clamp-3">{listing.description || 'No description.'}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-200/80 text-[10px] text-gray-500 font-medium">
                            <div>Stock: <span className="text-gray-900 font-bold">{listing.stock || 1}</span></div>
                            <div>Sold: <span className="text-gray-900 font-bold">{listing.sold_count || 0}</span></div>
                          </div>
                          <div className="pt-2 border-t border-gray-200 flex items-center justify-between mt-auto">
                            <span className="text-gray-900 font-black text-sm">NGN {listing.price.toLocaleString()}</span>
                            <div className="flex gap-1.5">
                              <button onClick={() => addToCart(listing)} className="inline-flex cursor-pointer items-center justify-center rounded border border-gray-300 hover:border-gold-600 text-gray-500 hover:text-gold-600 px-2.5 py-2 font-bold text-xs transition-all duration-300"><Plus className="h-3 w-3" /></button>
                              <button onClick={() => handleBuyListing(listing)} className="inline-flex cursor-pointer items-center justify-center rounded bg-gold-600 hover:bg-gold-700 text-white px-4 py-2 font-bold uppercase tracking-wider text-[10px] transition-all duration-300">Buy</button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">Shop Available Logs</h2>
                    <p className="text-[10px] text-gray-400 font-medium">Select a category to browse</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {SHOP_CATEGORIES.map((cat) => {
                      const stats = platformStats[cat.id] || { count: 0, totalValue: 0 };
                      return (
                      <button key={cat.id} onClick={() => { setSelectedPlatform(cat.id); setCategoryFilter(cat.id); }} className="group cursor-pointer text-left bg-white border border-gray-200 rounded-xl p-6 transition-all hover:border-gold-500 hover:shadow-lg hover:shadow-gold-500/5 hover:-translate-y-0.5 flex flex-col items-center text-center gap-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-xl shadow-sm transition-all group-hover:scale-110 group-hover:shadow-md" style={{ backgroundColor: cat.color }}>
                          {cat.logo}
                        </div>
                        <div>
                          <h3 className="font-extrabold text-gray-900 text-sm tracking-tight">{cat.name}</h3>
                          <p className="text-[11px] text-gray-400 leading-relaxed mt-1.5">{cat.desc}</p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] font-semibold">
                          <span className="inline-flex items-center gap-1 text-gray-500">
                            <Package className="h-3 w-3" />
                            {stats.count} product{stats.count !== 1 ? 's' : ''}
                          </span>
                          {stats.totalValue > 0 && (
                            <span className="text-gold-600 font-bold">
                              ₦{stats.totalValue.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gold-500 opacity-0 transition-all group-hover:opacity-100">
                          Browse Logs →
                        </span>
                      </button>
                      );
                    })}
                  </div>
                </>
              )}
            </motion.div>
          )}

          {activeTab === 'locker' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">My Delivered Locker</h2>
              {loading ? <div className="text-center py-12"><div className="h-6 w-6 animate-spin rounded-full border-2 border-gold-600 border-t-transparent mx-auto"></div></div>
              : purchasedLogs.length === 0 ? (
                <div className="text-center p-12 border border-dashed border-gray-200 rounded-xl"><p className="text-gray-400 text-xs">No purchases yet. Browse the shop!</p></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {purchasedLogs.map((log) => {
                    const vault = extractVault(log);
                    return (
                    <div key={log.id} className="bg-white border border-gray-300/60 rounded-xl p-6 relative flex flex-col gap-4 text-xs font-semibold text-gray-500">
                      <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                        <span className="text-gold-500 font-bold tracking-tight uppercase text-[11px] truncate max-w-[200px]">{log.title}</span>
                        <span className="rounded-full bg-green-500/10 text-green-500 text-[10px] border border-green-500/20 px-2 py-0.5">Delivered</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pb-3 border-b border-gray-200/60 text-[10px]">
                        <div><span className="text-gray-400 block uppercase tracking-wider">Order</span><span className="text-gray-900 font-bold">{log.order_number || `#${log.order_id || log.id}`}</span></div>
                        <div><span className="text-gray-400 block uppercase tracking-wider">Date</span><span className="text-gray-900">{new Date(log.purchased_at).toLocaleDateString()}</span></div>
                        <div><span className="text-gray-400 block uppercase tracking-wider">Platform</span><span className="text-gray-900">{log.platform || log.category || '—'}</span></div>
                        <div><span className="text-gray-400 block uppercase tracking-wider">Price</span><span className="text-gold-500 font-bold">₦{log.price.toLocaleString()}</span></div>
                      </div>
                      <div className="space-y-3 pt-2">
                        {log.email_credential && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3 flex justify-between items-center gap-4">
                            <div><span className="text-[9px] uppercase tracking-wider text-gray-400 block">EMAIL / USERNAME</span>
                              <span className={`text-[11px] tracking-wide text-gray-900 block truncate max-w-[200px] ${revealedCreds[`email-${log.id}`] ? '' : 'credential-blur'}`}>{log.email_credential}</span>
                            </div>
                            <div className="flex gap-1.5">
                              <button onClick={() => toggleCredentialReveal(`email-${log.id}`)} className="p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer">{revealedCreds[`email-${log.id}`] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                              <button onClick={() => copyToClipboard(log.email_credential || '')} className="p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer"><Copy className="h-3 w-3" /></button>
                            </div>
                          </div>
                        )}
                        {log.password_credential && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3 flex justify-between items-center gap-4">
                            <div><span className="text-[9px] uppercase tracking-wider text-gray-400 block">PASSWORD</span>
                              <span className={`text-[11px] tracking-wide text-gray-900 block truncate max-w-[200px] ${revealedCreds[`pass-${log.id}`] ? '' : 'credential-blur'}`}>{log.password_credential}</span>
                            </div>
                            <div className="flex gap-1.5">
                              <button onClick={() => toggleCredentialReveal(`pass-${log.id}`)} className="p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer">{revealedCreds[`pass-${log.id}`] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                              <button onClick={() => copyToClipboard(log.password_credential || '')} className="p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer"><Copy className="h-3 w-3" /></button>
                            </div>
                          </div>
                        )}
                        {vault.recovery_email && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3 flex justify-between items-center gap-4">
                            <div><span className="text-[9px] uppercase tracking-wider text-gray-400 block">RECOVERY EMAIL</span>
                              <span className={`text-[11px] tracking-wide text-gray-900 block truncate max-w-[200px] ${revealedCreds[`recovery_email-${log.id}`] ? '' : 'credential-blur'}`}>{vault.recovery_email}</span>
                            </div>
                            <div className="flex gap-1.5">
                              <button onClick={() => toggleCredentialReveal(`recovery_email-${log.id}`)} className="p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer">{revealedCreds[`recovery_email-${log.id}`] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                              <button onClick={() => copyToClipboard(vault.recovery_email || '')} className="p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer"><Copy className="h-3 w-3" /></button>
                            </div>
                          </div>
                        )}
                        {vault.recovery_password && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3 flex justify-between items-center gap-4">
                            <div><span className="text-[9px] uppercase tracking-wider text-gray-400 block">RECOVERY PASSWORD</span>
                              <span className={`text-[11px] tracking-wide text-gray-900 block truncate max-w-[200px] ${revealedCreds[`recovery_pass-${log.id}`] ? '' : 'credential-blur'}`}>{vault.recovery_password}</span>
                            </div>
                            <div className="flex gap-1.5">
                              <button onClick={() => toggleCredentialReveal(`recovery_pass-${log.id}`)} className="p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer">{revealedCreds[`recovery_pass-${log.id}`] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                              <button onClick={() => copyToClipboard(vault.recovery_password || '')} className="p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer"><Copy className="h-3 w-3" /></button>
                            </div>
                          </div>
                        )}
                        {vault.backup_codes && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3">
                            <span className="text-[9px] uppercase tracking-wider text-gray-400 block mb-1">BACKUP CODES</span>
                            <pre className={`text-[10px] font-mono text-gray-900 whitespace-pre-wrap ${revealedCreds[`backup-${log.id}`] ? '' : 'credential-blur'}`}>{vault.backup_codes}</pre>
                            <button onClick={() => toggleCredentialReveal(`backup-${log.id}`)} className="mt-1 p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer">{revealedCreds[`backup-${log.id}`] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                          </div>
                        )}
                        {vault.token_strings && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3">
                            <span className="text-[9px] uppercase tracking-wider text-gray-400 block mb-1">TOKENS</span>
                            <pre className={`text-[10px] font-mono text-gray-900 whitespace-pre-wrap ${revealedCreds[`tokens-${log.id}`] ? '' : 'credential-blur'}`}>{vault.token_strings}</pre>
                            <button onClick={() => toggleCredentialReveal(`tokens-${log.id}`)} className="mt-1 p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer">{revealedCreds[`tokens-${log.id}`] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                          </div>
                        )}
                        {vault.cookie_payloads && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3">
                            <span className="text-[9px] uppercase tracking-wider text-gray-400 block mb-1">COOKIES</span>
                            <pre className={`text-[10px] font-mono text-gray-900 whitespace-pre-wrap ${revealedCreds[`cookies-${log.id}`] ? '' : 'credential-blur'}`}>{vault.cookie_payloads}</pre>
                            <button onClick={() => toggleCredentialReveal(`cookies-${log.id}`)} className="mt-1 p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer">{revealedCreds[`cookies-${log.id}`] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                          </div>
                        )}
                        {vault.session_data && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3">
                            <span className="text-[9px] uppercase tracking-wider text-gray-400 block mb-1">SESSION DATA</span>
                            <pre className={`text-[10px] font-mono text-gray-900 whitespace-pre-wrap ${revealedCreds[`session-${log.id}`] ? '' : 'credential-blur'}`}>{vault.session_data}</pre>
                            <button onClick={() => toggleCredentialReveal(`session-${log.id}`)} className="mt-1 p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer">{revealedCreds[`session-${log.id}`] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                          </div>
                        )}
                        {vault.private_links && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3">
                            <span className="text-[9px] uppercase tracking-wider text-gray-400 block mb-1">PRIVATE LINKS</span>
                            <pre className={`text-[10px] font-mono text-gray-900 whitespace-pre-wrap ${revealedCreds[`links-${log.id}`] ? '' : 'credential-blur'}`}>{vault.private_links}</pre>
                            <button onClick={() => toggleCredentialReveal(`links-${log.id}`)} className="mt-1 p-1 px-2 rounded border border-gray-300 text-[10px] hover:border-gold-500 hover:text-gray-900 cursor-pointer">{revealedCreds[`links-${log.id}`] ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}</button>
                          </div>
                        )}
                        {vault.notes && (
                          <div className="rounded bg-gray-50 border border-gray-200 p-3">
                            <span className="text-[9px] uppercase tracking-wider text-gray-400 block mb-1">NOTES</span>
                            <p className="text-[11px] font-sans text-gray-500 font-medium whitespace-pre-wrap">{vault.notes}</p>
                          </div>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">Transaction Ledger</h2>
              {transactions.length === 0 ? (
                <div className="text-center p-12 border border-dashed border-gray-200 rounded-xl"><p className="text-gray-400 text-xs">No transactions yet.</p></div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                  <table className="w-full text-xs font-semibold text-gray-500">
                    <thead className="bg-gray-100 text-[10px] uppercase tracking-wider text-gray-400">
                      <tr><th className="py-4 px-6 text-left">Date</th><th className="py-4 px-6 text-left">Description</th><th className="py-4 px-6 text-left">Amount</th><th className="py-4 px-6 text-left">Status</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 font-medium">
                      {transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-gray-100">
                          <td className="py-4 px-6 text-gray-500">{new Date(tx.created_at).toLocaleDateString()}</td>
                          <td className="py-4 px-6 text-gray-900">{tx.description || 'Funding'}</td>
                          <td className="py-4 px-6 text-gold-500 font-bold">₦{tx.amount.toLocaleString()}</td>
                          <td className="py-4 px-6">
                            <span className={`inline-block rounded px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                              tx.status === 'approved' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : tx.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'
                            }`}>{tx.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'support' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-2xl bg-white p-8 rounded-xl border border-gray-200">
              <h2 className="text-sm font-bold uppercase tracking-widest text-gold-500 mb-6">Support Ticket</h2>
              <form onSubmit={handleSupportTicket} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase tracking-widest text-gray-500 mb-2">Describe your issue *</label>
                  <textarea value={ticketMessage} onChange={(e) => setTicketMessage(e.target.value)} required placeholder="Provide details..." rows={6} className="w-full rounded bg-gray-50 border border-gray-200 py-3.5 px-4 text-xs font-medium text-gray-900 focus:outline-none focus:border-gold-500 resize-none font-sans" />
                </div>
                <button type="submit" disabled={ticketSubmitting} className="inline-flex cursor-pointer text-xs font-bold uppercase tracking-wider rounded bg-gold-600 hover:bg-gold-700 text-white px-6 py-3 transition-all duration-300 disabled:opacity-50">{ticketSubmitting ? 'Submitting...' : 'Submit Ticket'}</button>
              </form>
            </motion.div>
          )}
        </div>

        {/* Cart Drawer */}
        <AnimatePresence>
          {cartOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCartOpen(false)} className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-40" />
              <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="fixed top-0 right-0 h-full w-full max-w-md bg-white border-l border-gray-200 z-50 flex flex-col shadow-2xl">
                <div className="flex items-center justify-between p-5 border-b border-gray-200">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="h-5 w-5 text-gold-500" />
                    <h2 className="text-sm font-bold uppercase tracking-widest text-gray-800">Cart</h2>
                    {cart.length > 0 && <span className="rounded-full bg-gold-600 text-white text-[9px] font-black px-2 py-0.5">{cart.length}</span>}
                  </div>
                  <button onClick={() => setCartOpen(false)} className="p-1.5 rounded border border-gray-200 text-gray-400 hover:text-gray-900 hover:border-gray-400 transition-all cursor-pointer"><X className="h-4 w-4" /></button>
                </div>

                <div className="flex-1 overflow-y-auto p-5">
                  {cart.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                      <ShoppingCart className="h-12 w-12 text-gray-200 mb-4" />
                      <p className="text-xs font-semibold text-gray-400">Your cart is empty.</p>
                      <p className="text-[10px] text-gray-300 mt-1">Browse the shop and tap + to add items.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {cart.map((item, index) => (
                        <div key={`${item.id}-${index}`} className="flex items-center gap-4 p-3 rounded-lg border border-gray-200 bg-gray-50">
                          <div className="flex-1 min-w-0">
                            <span className="text-[9px] uppercase tracking-wider text-gold-500 font-bold">{item.platform}</span>
                            <h4 className="text-xs font-extrabold text-gray-900 truncate">{item.title}</h4>
                            <span className="text-xs font-black text-gold-600">NGN {item.price.toLocaleString()}</span>
                          </div>
                          <button onClick={() => removeFromCart(item.id)} className="p-1.5 rounded border border-red-200 text-red-400 hover:bg-red-50 hover:border-red-400 transition-all cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {cart.length > 0 && (() => {
                  const total = cart.reduce((sum, item) => sum + item.price, 0);
                  const walletBalance = profile?.wallet_balance || 0;
                  const sufficient = walletBalance >= total;
                  return (
                    <div className="border-t border-gray-200 p-5 space-y-3 bg-white">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total ({cart.length} item{cart.length > 1 ? 's' : ''})</span>
                        <span className="font-black text-gold-600">NGN {total.toLocaleString()}</span>
                      </div>
                      {sufficient ? (
                        <div className="space-y-2">
                          <div className="text-[10px] text-green-600 font-semibold text-center bg-green-50 border border-green-200 rounded py-1.5">✓ Balance sufficient — pay with wallet</div>
                          <div className="flex gap-2">
                            <button onClick={clearCart} className="flex-1 py-2.5 rounded border border-gray-300 text-gray-500 hover:text-red-500 hover:border-red-300 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer">Clear</button>
                            <button onClick={handleCartCheckout} className="flex-1 py-2.5 rounded bg-gold-600 hover:bg-gold-700 text-white text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer active:scale-95">Pay via Wallet</button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="text-[10px] text-amber-600 font-semibold text-center bg-amber-50 border border-amber-200 rounded py-1.5">Insufficient balance — pay with card/bank</div>
                          <div className="flex gap-2">
                            <button onClick={clearCart} className="flex-1 py-2.5 rounded border border-gray-300 text-gray-500 hover:text-red-500 hover:border-red-300 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer">Clear</button>
                            <PaystackCheckout
                              email={user.email}
                              amount={total}
                              onSuccess={handleCartPaystackSuccess}
                              onClose={handleCartPaystackClose}
                              className="flex-1 py-2.5 rounded bg-gold-600 hover:bg-gold-700 text-white text-[10px] font-bold uppercase tracking-wider transition-all active:scale-95 cursor-pointer disabled:opacity-50 text-center"
                            >
                              Pay via Paystack
                            </PaystackCheckout>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
