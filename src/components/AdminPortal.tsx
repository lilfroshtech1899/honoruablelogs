import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Terminal, ShieldCheck, Plus, Trash2, Key, HelpCircle, Sliders, Check, X,
  Search, AlertTriangle, Database, ShieldAlert, CheckCircle, RefreshCw, FileText, Lock,
  Edit3, Eye, EyeOff, Package, ShoppingCart, Users, BarChart3, DollarSign,
  TrendingUp, Activity, Globe, ToggleLeft, ToggleRight, Box, CreditCard,
  Smartphone,
} from 'lucide-react';
import { supabase, subscribeToTableChanges } from '../supabase';
import type {
  DigitalListing, Transaction, SupportDispute, SystemConfig, Profile,
  BoostRequest, DashboardStats, Order, Inventory,
} from '../types';
import * as api from '../lib/api';
import Logo from './Logo';

interface AdminPortalProps {
  onBackToLanding: () => void;
  showNotification: (msg: string, type: 'success' | 'error' | 'info') => void;
}

type AdminTab = 'dashboard' | 'listings' | 'orders' | 'transactions' | 'boosts' | 'disputes' | 'config' | 'users';

export default function AdminPortal({ onBackToLanding, showNotification }: AdminPortalProps) {
  const [isAdminLoggedIn, setIsAdminLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Data
  const [listings, setListings] = useState<DigitalListing[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [disputes, setDisputes] = useState<SupportDispute[]>([]);
  const [boostRequests, setBoostRequests] = useState<BoostRequest[]>([]);
  const [systemConfig, setSystemConfig] = useState<SystemConfig | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    total_users: 0, total_orders: 0, total_revenue: 0,
    total_listings_published: 0, total_inventory: 0,
    recent_purchases: 0, pending_orders: 0, pending_disputes: 0,
  });
  const [inventory, setInventory] = useState<Inventory[]>([]);

  // Filters
  const [searchUserQuery, setSearchUserQuery] = useState('');
  const [purchaseFilter, setPurchaseFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('all');
  const purchaseFilterRef = useRef(purchaseFilter);
  const [orderFilter, setOrderFilter] = useState<string>('all');

  // New Listing Form State
  const [listPlatform, setListPlatform] = useState('');
  const [listTitle, setListTitle] = useState('');
  const [listPrice, setListPrice] = useState('');
  const [listImage, setListImage] = useState('');
  const [listDesc, setListDescription] = useState('');
  const [listAge, setListAge] = useState('');
  const [listFollowers, setListFollowers] = useState('');
  const [listLikes, setListLikes] = useState('');
  const [listEngagement, setListEngagement] = useState('');
  const [listMonetization, setListMonetization] = useState('Unknown');
  const [listCanPages, setListCanPages] = useState('Unknown');
  const [listRegion, setListRegion] = useState('');
  const [listEmailStatus, setListEmailStatus] = useState('Verified');
  const [listRecoveryStatus, setListRecoveryStatus] = useState('Not Set');
  const [vaultUsername, setVaultUsername] = useState('');
  const [vaultPassword, setVaultPassword] = useState('');
  const [vaultRecoveryEmail, setVaultRecoveryEmail] = useState('');
  const [vaultRecoveryPass, setVaultRecoveryPass] = useState('');
  const [vaultBackupCodes, setVaultBackupCodes] = useState('');
  const [vaultTokens, setVaultTokenStrings] = useState('');
  const [vaultCookies, setVaultCookiePayloads] = useState('');
  const [vaultSession, setVaultSessionData] = useState('');
  const [vaultLinks, setVaultPrivateLinks] = useState('');
  const [vaultNotes, setVaultSecretNotes] = useState('');
  const [uploadSubmitting, setUploadSubmitting] = useState(false);

  // Edit Modal State
  const [editingListing, setEditingListing] = useState<DigitalListing | null>(null);
  const [editForm, setEditForm] = useState<Partial<DigitalListing>>({});

  // Config State
  const [cfgBank, setCfgBank] = useState('');
  const [cfgNumber, setCfgNumber] = useState('');
  const [cfgHolder, setCfgHolder] = useState('');
  const [cfgCrypto, setCfgCrypto] = useState('');
  const [configSubmitting, setConfigSubmitting] = useState(false);

  // Dispute
  const [currentTicketReply, setCurrentTicketReply] = useState<{ [key: number]: string }>({});

  // Selected vault data for modal
  const [selectedVaultData, setSelectedVaultData] = useState<DigitalListing | null>(null);

  useEffect(() => {
    const flag = sessionStorage.getItem('admin_session_auth');
    if (flag === 'true') {
      setIsAdminLoading(true);
    }
  }, []);

  useEffect(() => {
    if (isAdminLoggedIn) {
      loadAllData();
      const unsubs: (() => void)[] = [
        subscribeToTableChanges('digital_listings', () => { fetchListings(); fetchStats(); }),
        subscribeToTableChanges('transactions', () => fetchTransactions()),
        subscribeToTableChanges('orders', () => { fetchOrders(); fetchStats(); }),
        subscribeToTableChanges('support_disputes', () => fetchDisputes()),
        subscribeToTableChanges('profiles', () => fetchProfiles()),
        subscribeToTableChanges('boost_requests', () => fetchBoostRequests()),
      ];
      return () => unsubs.forEach(fn => fn());
    }
  }, [isAdminLoggedIn]);

  const loadAllData = () => {
    fetchListings();
    fetchTransactions();
    fetchOrders();
    fetchDisputes();
    fetchConfig();
    fetchProfiles();
    fetchStats();
    fetchBoostRequests();
  };

  const fetchListings = async () => {
    try { setListings(await api.fetchListings()); }
    catch { console.warn('Listings fetch skipped'); }
  };

  const fetchTransactions = async () => {
    try { setTransactions(await api.fetchTransactions(purchaseFilterRef.current)); }
    catch { console.warn('Transactions fetch skipped'); }
  };

  useEffect(() => {
    purchaseFilterRef.current = purchaseFilter;
    fetchTransactions();
  }, [purchaseFilter]);

  const fetchOrders = async () => {
    try { setOrders(await api.fetchOrders()); }
    catch { console.warn('Orders fetch skipped'); }
  };

  const fetchDisputes = async () => {
    try { setDisputes(await api.fetchOpenDisputes()); }
    catch { console.warn('Disputes fetch skipped'); }
  };

  const fetchBoostRequests = async () => {
    try { setBoostRequests(await api.fetchAllBoostRequests()); }
    catch { console.warn('Boost requests fetch skipped'); }
  };

  const fetchConfig = async () => {
    try {
      const config = await api.fetchSystemConfig();
      if (config) {
        setSystemConfig(config);
        setCfgBank(config.bank_name || '');
        setCfgNumber(config.account_number || '');
        setCfgHolder(config.account_holder_name || '');
        setCfgCrypto(config.crypto_wallet_address || '');
      }
    } catch {}
  };

  const fetchProfiles = async () => {
    try {
      if (searchUserQuery) setProfiles(await api.searchProfiles(searchUserQuery));
      else setProfiles(await api.fetchAllProfiles());
    } catch {}
  };

  const fetchStats = async () => {
    try { setStats(await api.fetchDashboardStats()); }
    catch { console.warn('Stats fetch skipped'); }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUsername || !adminPassword) {
      showNotification('Please enter credentials.', 'error');
      return;
    }
    setAuthLoading(true);
    api.setAdminSession();
    try {
      const verified = await api.verifyAdminCredentials(adminUsername, adminPassword);
      if (verified) {
        setIsAdminLoading(true);
        showNotification('Access Granted.', 'success');
      } else {
        api.clearAdminSession();
        throw new Error('Invalid credentials or Supabase auth failed.');
      }
    } catch (err: any) {
      api.clearAdminSession();
      showNotification(err.message || 'Login failed.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await api.clearAdminSession();
    setIsAdminLoading(false);
    onBackToLanding();
  };

  const handleUploadListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listPlatform || !listTitle || !listPrice) {
      showNotification('Platform, Title and Price are required.', 'error');
      return;
    }
    setUploadSubmitting(true);
    try {
      await api.createListing({
        platform: listPlatform, title: listTitle, price: parseFloat(listPrice) || 0,
        preview_image: listImage || null, description: listDesc || null,
        stock: 1,
        account_age: listAge || null, followers_count: listFollowers || null,
        likes_count: listLikes || null, engagement_rate: listEngagement || null,
        monetization_status: listMonetization || null, can_create_pages: listCanPages || null,
        region: listRegion || null, linked_email_status: listEmailStatus || null,
        recovery_status: listRecoveryStatus || null,
        account_username: vaultUsername || null, account_password: vaultPassword || null,
        recovery_email: vaultRecoveryEmail || null, recovery_password: vaultRecoveryPass || null,
        backup_codes: vaultBackupCodes || null, token_strings: vaultTokens || null,
        cookie_payloads: vaultCookies || null, session_data: vaultSession || null,
        private_links: vaultLinks || null, secret_notes: vaultNotes || null,
      });
      showNotification('Listing created successfully!', 'success');
      resetListingForm();
      fetchListings();
    } catch (err: any) {
      showNotification(err.message || 'Creation failed.', 'error');
    } finally {
      setUploadSubmitting(false);
    }
  };

  const resetListingForm = () => {
    setListPlatform(''); setListTitle(''); setListPrice(''); setListImage('');
    setListDescription(''); setListAge(''); setListFollowers('');
    setListLikes(''); setListEngagement(''); setVaultUsername(''); setVaultPassword('');
    setVaultRecoveryEmail(''); setVaultRecoveryPass(''); setVaultBackupCodes('');
    setVaultTokenStrings(''); setVaultCookiePayloads(''); setVaultSessionData('');
    setVaultPrivateLinks(''); setVaultSecretNotes('');
  };

  const handleDeleteListing = async (id: number) => {
    if (!window.confirm('Permanently delete this listing?')) return;
    try {
      await api.deleteListing(id);
      showNotification('Listing deleted.', 'success');
      fetchListings();
    } catch (err: any) {
      showNotification(err.message || 'Delete failed.', 'error');
    }
  };

  const handlePublishListing = async (id: number) => {
    try {
      await api.publishListing(id);
      showNotification('Listing published!', 'success');
      fetchListings();
    } catch (err: any) {
      showNotification(err.message || 'Publish failed.', 'error');
    }
  };

  const handleUnpublishListing = async (id: number) => {
    try {
      await api.unpublishListing(id);
      showNotification('Listing unpublished.', 'info');
      fetchListings();
    } catch (err: any) {
      showNotification(err.message || 'Unpublish failed.', 'error');
    }
  };

  const openEditModal = (listing: DigitalListing) => {
    setEditingListing(listing);
    setEditForm({
      title: listing.title, platform: listing.platform, price: listing.price,
      description: listing.description, preview_image: listing.preview_image,
      account_username: listing.account_username,
      account_password: listing.account_password, secret_notes: listing.secret_notes,
      backup_codes: listing.backup_codes,
    });
  };

  const handleEditSave = async () => {
    if (!editingListing) return;
    try {
      await api.updateListing(editingListing.id, editForm);
      showNotification('Listing updated!', 'success');
      setEditingListing(null);
      fetchListings();
    } catch (err: any) {
      showNotification(err.message || 'Update failed.', 'error');
    }
  };

  const handleApproveTransaction = async (tx: Transaction) => {
    if (!window.confirm(`Approve NGN ${tx.amount.toLocaleString()}?`)) return;
    try {
      const isFunding = tx.description?.includes('Funding');
      if (isFunding) {
        await api.approveTransaction(tx.id, tx.user_id, tx.amount);
      } else {
        await api.approveTransaction(tx.id);
      }
      showNotification('Transaction approved.', 'success');
      fetchTransactions();
    } catch (err: any) {
      showNotification(err.message || 'Approval failed.', 'error');
    }
  };

  const handleRejectTransaction = async (txId: number) => {
    if (!window.confirm('Reject this transaction?')) return;
    try {
      await api.rejectTransaction(txId);
      showNotification('Transaction rejected.', 'info');
      fetchTransactions();
    } catch (err: any) {
      showNotification(err.message || 'Rejection failed.', 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: Order['status']) => {
    try {
      await api.updateOrderStatus(orderId, status);
      showNotification(`Order ${status}.`, 'success');
      fetchOrders();
    } catch (err: any) {
      showNotification(err.message || 'Update failed.', 'error');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSubmitting(true);
    try {
      await api.saveSystemConfig({
        bank_name: cfgBank || null, account_number: cfgNumber || null,
        account_holder_name: cfgHolder || null, crypto_wallet_address: cfgCrypto || null,
      });
      showNotification('Configuration saved.', 'success');
      fetchConfig();
    } catch (err: any) {
      showNotification(err.message || 'Save failed.', 'error');
    } finally {
      setConfigSubmitting(false);
    }
  };

  const handleResolveTicket = async (ticketId: number) => {
    const responseText = currentTicketReply[ticketId];
    if (!responseText?.trim()) {
      showNotification('Please enter a response.', 'error');
      return;
    }
    try {
      await api.resolveDispute(ticketId, responseText);
      showNotification('Ticket resolved.', 'success');
      setCurrentTicketReply(prev => ({ ...prev, [ticketId]: '' }));
      fetchDisputes();
    } catch (err: any) {
      showNotification(err.message || 'Error.', 'error');
    }
  };

  const handleProfileBanToggle = async (profileObj: Profile) => {
    if (!window.confirm(`Toggle suspension for ${profileObj.email}?`)) return;
    try {
      await api.toggleProfileBan(profileObj.id, profileObj.is_banned);
      showNotification('Profile updated.', 'success');
      fetchProfiles();
    } catch (err: any) {
      showNotification(err.message || 'Error.', 'error');
    }
  };

  const handleBoostStatusUpdate = async (id: number, status: string) => {
    try {
      await api.updateBoostRequestStatus(id, status);
      showNotification(`Boost ${status}.`, 'success');
      fetchBoostRequests();
    } catch (err: any) {
      showNotification(err.message || 'Error.', 'error');
    }
  };

  const TAB_ICONS: Record<AdminTab, React.ReactNode> = {
    dashboard: <BarChart3 className="h-4 w-4" />,
    listings: <Database className="h-4 w-4" />,
    orders: <ShoppingCart className="h-4 w-4" />,
    transactions: <CreditCard className="h-4 w-4" />,
    boosts: <TrendingUp className="h-4 w-4" />,
    disputes: <HelpCircle className="h-4 w-4" />,
    config: <Sliders className="h-4 w-4" />,
    users: <Users className="h-4 w-4" />,
  };

  const filterOrders = orders.filter(o => orderFilter === 'all' || o.status === orderFilter);

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <header className="border-b border-gray-200 bg-white/92 px-4 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="rounded bg-gold-600/10 px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-gold-500 border border-gold-600/30">Admin Workspace v2</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleLogout} className="text-xs font-semibold bg-transparent border border-gray-200 cursor-pointer hover:border-gray-600 hover:text-gray-900 text-gray-500 rounded px-4 py-2 transition-all active:scale-95">Sign Out</button>
          </div>
        </div>
      </header>

      {!isAdminLoggedIn ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 shadow-2xl space-y-6">
            <div className="text-center">
              <ShieldAlert className="h-10 w-10 text-gold-500 mx-auto" />
              <h1 className="text-sm font-black uppercase text-gold-100 tracking-wider mt-3">Authorization Required</h1>
              <p className="text-[10px] text-gray-400 mt-1 uppercase">Authorised Administrators only</p>
            </div>
            <form onSubmit={handleAdminLogin} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block text-gray-400 mb-2 uppercase text-[9px] tracking-wider">Username</label>
                <input type="text" value={adminUsername} onChange={(e) => setAdminUsername(e.target.value)} placeholder="admin" required className="w-full rounded bg-white border border-gray-200 py-3 px-4 text-xs font-medium text-gray-900 focus:outline-none focus:border-gold-500" />
              </div>
              <div>
                <label className="block text-gray-400 mb-2 uppercase text-[9px] tracking-wider">Passcode</label>
                <input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="••••••••" required className="w-full rounded bg-white border border-gray-200 py-3 px-4 text-xs font-medium text-gray-900 focus:outline-none focus:border-gold-500" />
              </div>
              <button type="submit" disabled={authLoading} className="w-full inline-flex cursor-pointer items-center justify-center rounded bg-gold-600 py-3.5 text-xs font-bold uppercase tracking-wider text-white transition-all hover:brightness-110 active:scale-98">
                {authLoading ? 'Authorizing...' : 'Unlock Console'}
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-10 flex flex-col md:flex-row gap-8">
          <aside className="w-full md:w-[200px] flex flex-col gap-1 inline-flex shrink-0">
            <span className="text-[9px] font-black uppercase tracking-wider text-gray-400 px-3 mb-2">CONTROL PANEL</span>
            {(Object.keys(TAB_ICONS) as AdminTab[]).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`text-left px-3 py-2.5 rounded text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === tab ? 'bg-gold-500/10 text-gold-500 font-extrabold border-l-2 border-gold-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gold-600'
                }`}
              >
                {TAB_ICONS[tab]}
                {tab === 'dashboard' ? 'Dashboard' : tab === 'listings' ? 'Catalog' : tab === 'orders' ? 'Orders' : tab === 'transactions' ? 'Payments' : tab === 'boosts' ? 'Boosts' : tab === 'disputes' ? 'Disputes' : tab === 'config' ? 'Config' : 'Users'}
              </button>
            ))}
          </aside>

          <div className="flex-1 min-w-0">
            {/* DASHBOARD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6 animate-fade-in">
                <div><h2 className="text-lg font-bold text-gold-500">Dashboard</h2><p className="text-[10px] text-gray-400 uppercase">Live platform metrics</p></div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Users', value: stats.total_users, icon: <Users className="h-5 w-5" />, color: 'text-blue-500' },
                    { label: 'Total Orders', value: stats.total_orders, icon: <ShoppingCart className="h-5 w-5" />, color: 'text-green-500' },
                    { label: 'Revenue (NGN)', value: `₦${stats.total_revenue.toLocaleString()}`, icon: <DollarSign className="h-5 w-5" />, color: 'text-gold-500' },
                    { label: 'Published Logs', value: stats.total_listings_published, icon: <Database className="h-5 w-5" />, color: 'text-purple-500' },
                    { label: 'Total Inventory', value: stats.total_inventory, icon: <Package className="h-5 w-5" />, color: 'text-cyan-500' },
                    { label: 'Purchases', value: stats.recent_purchases, icon: <Activity className="h-5 w-5" />, color: 'text-emerald-500' },
                    { label: 'Pending Orders', value: stats.pending_orders, icon: <AlertTriangle className="h-5 w-5" />, color: 'text-yellow-500' },
                    { label: 'Open Disputes', value: stats.pending_disputes, icon: <HelpCircle className="h-5 w-5" />, color: 'text-red-500' },
                  ].map(s => (
                    <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-5 space-y-2">
                      <div className={`${s.color}`}>{s.icon}</div>
                      <div className="text-2xl font-extrabold text-gray-900">{s.value}</div>
                      <div className="text-[10px] text-gray-400 uppercase font-semibold">{s.label}</div>
                    </div>
                  ))}
                </div>
                <button onClick={fetchStats} className="flex items-center gap-2 text-xs text-gray-400 hover:text-gray-900 cursor-pointer">
                  <RefreshCw className="h-3 w-3" /> Refresh
                </button>
              </div>
            )}

            {/* LISTINGS */}
            {activeTab === 'listings' && (
              <div className="space-y-10 animate-fade-in">
                <div className="bg-white p-6 rounded-xl border border-gray-200">
                  <h2 className="text-sm font-bold uppercase tracking-widest text-gold-500 mb-1">Create New Listing</h2>
                  <p className="text-[10px] text-gray-400 uppercase mb-6">Add a new product/log to the catalog</p>
                  <form onSubmit={handleUploadListing} className="space-y-6 text-xs font-semibold">
                    <div className="p-4 rounded border border-gray-200 bg-gray-50 space-y-4">
                      <span className="text-[9px] font-black uppercase text-gold-500 tracking-wider">PUBLIC METADATA</span>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-gray-400 mb-2">Platform *</label>
                          <select value={listPlatform} onChange={(e) => setListPlatform(e.target.value)} required className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none focus:border-gold-500">
                            <option value="">Platform</option>
                            <option value="Facebook">Facebook</option>
                            <option value="Instagram">Instagram</option>
                            <option value="TikTok">TikTok</option>
                            <option value="YouTube">YouTube</option>
                            <option value="Twitter / X">Twitter / X</option>
                            <option value="Netflix">Netflix</option>
                            <option value="Spotify">Spotify</option>
                            <option value="VPN">VPN Nodes</option>
                          </select>
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-gray-400 mb-2">Title *</label>
                          <input type="text" value={listTitle} onChange={(e) => setListTitle(e.target.value)} required className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none focus:border-gold-500" />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-gray-400 mb-2">Price NGN *</label>
                          <input type="number" value={listPrice} onChange={(e) => setListPrice(e.target.value)} required className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none text-gold-500" />
                        </div>
                        <div>
                          <label className="block text-gray-400 mb-2">Image URL</label>
                          <input type="url" value={listImage} onChange={(e) => setListImage(e.target.value)} className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none" />
                        </div>
                      </div>
                      <div><label className="block text-gray-400 mb-2">Description</label>
                        <textarea value={listDesc} onChange={(e) => setListDescription(e.target.value)} rows={2} className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none resize-none" />
                      </div>
                    </div>
                    <div className="p-4 rounded border border-gray-200 bg-gray-50 space-y-4">
                      <span className="text-[9px] font-black uppercase text-gold-500 tracking-wider">SPECIFICATIONS</span>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div><label className="block text-gray-400 mb-1.5">Account Age</label><input type="text" value={listAge} onChange={(e) => setListAge(e.target.value)} placeholder="e.g. 2 years" className="w-full rounded bg-gray-50 border border-gray-300 py-2 px-3 text-xs" /></div>
                        <div><label className="block text-gray-400 mb-1.5">Followers</label><input type="text" value={listFollowers} onChange={(e) => setListFollowers(e.target.value)} placeholder="e.g. 10K" className="w-full rounded bg-gray-50 border border-gray-300 py-2 px-3 text-xs" /></div>
                        <div><label className="block text-gray-400 mb-1.5">Likes</label><input type="text" value={listLikes} onChange={(e) => setListLikes(e.target.value)} placeholder="e.g. 1500" className="w-full rounded bg-gray-50 border border-gray-300 py-2 px-3 text-xs" /></div>
                        <div><label className="block text-gray-400 mb-1.5">Engagement %</label><input type="text" value={listEngagement} onChange={(e) => setListEngagement(e.target.value)} placeholder="e.g. 4.5%" className="w-full rounded bg-gray-50 border border-gray-300 py-2 px-3 text-xs" /></div>
                      </div>
                    </div>
                    <div className="p-4 rounded border border-yellow-500/20 bg-yellow-500/5 space-y-4">
                      <span className="text-[9px] font-black uppercase text-amber-500 tracking-wider">VAULT DATA (Delivered to buyer)</span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div><label className="block text-gray-400 mb-1.5">Username/Email</label><input type="text" value={vaultUsername} onChange={(e) => setVaultUsername(e.target.value)} className="w-full rounded bg-gray-50 border border-gray-200 py-2 px-3 text-xs" /></div>
                        <div><label className="block text-gray-400 mb-1.5">Password</label><input type="text" value={vaultPassword} onChange={(e) => setVaultPassword(e.target.value)} className="w-full rounded bg-gray-50 border border-gray-200 py-2 px-3 text-xs" /></div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div><label className="block text-gray-400 mb-1.5">Backup Codes</label><textarea value={vaultBackupCodes} onChange={(e) => setVaultBackupCodes(e.target.value)} rows={2} className="w-full rounded bg-gray-50 border border-gray-200 py-2 px-3 text-xs resize-none" /></div>
                        <div><label className="block text-gray-400 mb-1.5">Secret Notes</label><textarea value={vaultNotes} onChange={(e) => setVaultSecretNotes(e.target.value)} rows={2} className="w-full rounded bg-gray-50 border border-gray-200 py-2 px-3 text-xs resize-none" /></div>
                      </div>
                    </div>
                    <button type="submit" disabled={uploadSubmitting} className="w-full inline-flex cursor-pointer items-center justify-center rounded bg-gold-600 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:brightness-110 transition-all disabled:opacity-50">
                      {uploadSubmitting ? 'Creating...' : 'Create Listing'}
                    </button>
                  </form>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-200">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-gray-500 mb-6">Catalog ({listings.length})</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-semibold">
                      <thead className="bg-gray-100 text-[10px] uppercase tracking-wider text-gray-400">
                        <tr>
                          <th className="py-4 px-6 text-left">Listing</th>
                          <th className="py-4 px-6 text-left">Platform</th>
                          <th className="py-4 px-6 text-left">Price</th>
                          <th className="py-4 px-6 text-left">Stock</th>
                          <th className="py-4 px-6 text-left">Published</th>
                          <th className="py-4 px-6 text-left">Status</th>
                          <th className="py-4 px-6 text-left w-[200px]">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 font-medium">
                        {listings.map((item) => (
                          <tr key={item.id} className="hover:bg-gray-100">
                            <td className="py-4 px-6 font-bold text-gray-900 truncate max-w-[200px]">{item.title}</td>
                            <td className="py-4 px-6 text-gray-500">{item.platform}</td>
                            <td className="py-4 px-6 text-gold-500 font-extrabold">₦{item.price.toLocaleString()}</td>
                            <td className="py-4 px-6">{item.stock || 1}</td>
                            <td className="py-4 px-6">
                              {item.published ? (
                                <span className="text-green-500 text-[10px] font-black flex items-center gap-1"><CheckCircle className="h-3 w-3" /> Live</span>
                              ) : (
                                <span className="text-gray-400 text-[10px] font-black">Draft</span>
                              )}
                            </td>
                            <td className="py-4 px-6">
                              <span className={`inline-block rounded px-2 py-0.5 text-[9px] uppercase tracking-wider font-black ${item.listing_status === 'available' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                                {item.listing_status}
                              </span>
                            </td>
                            <td className="py-4 px-6">
                              <div className="flex gap-1.5 flex-wrap">
                                {item.published ? (
                                  <button onClick={() => handleUnpublishListing(item.id)} className="px-2 py-1 rounded bg-yellow-600/10 border border-yellow-600/30 text-yellow-500 text-[9px] font-bold hover:bg-yellow-600 hover:text-white cursor-pointer transition-all">Unpublish</button>
                                ) : (
                                  <button onClick={() => handlePublishListing(item.id)} className="px-2 py-1 rounded bg-green-600/10 border border-green-600/30 text-green-500 text-[9px] font-bold hover:bg-green-600 hover:text-white cursor-pointer transition-all">Publish</button>
                                )}
                                <button onClick={() => openEditModal(item)} className="px-2 py-1 rounded bg-blue-600/10 border border-blue-600/30 text-blue-500 text-[9px] font-bold hover:bg-blue-600 hover:text-white cursor-pointer transition-all">Edit</button>
                                <button onClick={() => handleDeleteListing(item.id)} className="px-2 py-1 rounded bg-red-600/10 border border-red-600/30 text-red-500 text-[9px] font-bold hover:bg-red-600 hover:text-white cursor-pointer transition-all">Delete</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ORDERS */}
            {activeTab === 'orders' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div><h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">Order Management</h2><p className="text-[10px] text-gray-400 uppercase mt-0.5">Track and update order statuses</p></div>
                  <div className="flex gap-2 flex-wrap">
                    {['all', 'pending', 'paid', 'completed', 'cancelled', 'refunded'].map((s) => (
                      <button key={s} onClick={() => setOrderFilter(s)}
                        className={`px-3 py-1.5 rounded text-[10px] font-black uppercase tracking-wider border cursor-pointer transition-all ${orderFilter === s ? 'bg-gold-600 text-white border-gold-600' : 'border-gray-300 text-gray-500 hover:text-gray-900'}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-semibold">
                      <thead className="bg-gray-100 text-[10px] uppercase tracking-wider text-gray-400">
                        <tr>
                          <th className="py-4 px-6 text-left">Order #</th>
                          <th className="py-4 px-6 text-left">Email</th>
                          <th className="py-4 px-6 text-left">Amount</th>
                          <th className="py-4 px-6 text-left">Status</th>
                          <th className="py-4 px-6 text-left">Date</th>
                          <th className="py-4 px-6 text-left">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 font-medium">
                        {filterOrders.length === 0 ? (
                          <tr><td colSpan={6} className="py-8 text-center text-gray-400">No orders found.</td></tr>
                        ) : filterOrders.map((o) => (
                          <tr key={o.id} className="hover:bg-gray-100">
                            <td className="py-4 px-6 text-gray-900 font-mono">{o.order_number}</td>
                            <td className="py-4 px-6 text-gray-500">{o.email || 'n/a'}</td>
                            <td className="py-4 px-6 text-gold-500 font-bold">₦{o.total_amount.toLocaleString()}</td>
                            <td className="py-4 px-6">
                              <span className={`inline-block rounded px-2 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                                o.status === 'completed' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                                o.status === 'paid' ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' :
                                o.status === 'cancelled' ? 'bg-red-500/10 text-red-500 border border-red-500/20' :
                                o.status === 'refunded' ? 'bg-purple-500/10 text-purple-500 border border-purple-500/20' :
                                'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                              }`}>{o.status}</span>
                            </td>
                            <td className="py-4 px-6 text-gray-400">{new Date(o.created_at).toLocaleDateString()}</td>
                            <td className="py-4 px-6">
                              {o.status === 'pending' && (
                                <div className="flex gap-1.5">
                                  <button onClick={() => handleUpdateOrderStatus(o.id, 'paid')} className="px-2 py-1 rounded bg-blue-600/10 border border-blue-600/30 text-blue-500 text-[9px] font-bold cursor-pointer hover:bg-blue-600 hover:text-white transition-all">Mark Paid</button>
                                  <button onClick={() => handleUpdateOrderStatus(o.id, 'cancelled')} className="px-2 py-1 rounded bg-red-600/10 border border-red-600/30 text-red-500 text-[9px] font-bold cursor-pointer hover:bg-red-600 hover:text-white transition-all">Cancel</button>
                                </div>
                              )}
                              {o.status === 'paid' && (
                                <button onClick={() => handleUpdateOrderStatus(o.id, 'completed')} className="px-2 py-1 rounded bg-green-600/10 border border-green-600/30 text-green-500 text-[9px] font-bold cursor-pointer hover:bg-green-600 hover:text-white transition-all">Complete</button>
                              )}
                              {(o.status === 'completed' || o.status === 'cancelled') && (
                                <span className="text-[10px] text-gray-400">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TRANSACTIONS */}
            {activeTab === 'transactions' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div><h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">Payment Queue</h2><p className="text-[10px] text-gray-400 uppercase mt-0.5">Approve funding requests and purchases</p></div>
                  <div className="flex gap-2">
                    {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => (
                      <button key={f} onClick={() => setPurchaseFilter(f)}
                        className={`px-3 py-1.5 rounded text-[10px] font-black uppercase tracking-wider border cursor-pointer transition-all ${purchaseFilter === f ? 'bg-gold-600 text-white border-gold-600' : 'border-gray-300 text-gray-500 hover:text-gray-900'}`}>
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-semibold">
                      <thead className="bg-gray-100 text-[10px] uppercase tracking-wider text-gray-400">
                        <tr><th className="py-4 px-6 text-left">Purpose</th><th className="py-4 px-6 text-left">Client</th><th className="py-4 px-6 text-left">Reference</th><th className="py-4 px-6 text-left">Amount</th><th className="py-4 px-6 text-left">Actions</th></tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 font-medium">
                        {transactions.length === 0 ? (
                          <tr><td colSpan={5} className="py-8 text-center text-gray-400">No transactions.</td></tr>
                        ) : transactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-gray-100">
                            <td className="py-4 px-6 text-gray-900 font-extrabold truncate max-w-[200px]">{tx.description || 'Funding'}</td>
                            <td className="py-4 px-6 text-gray-500">{tx.email || 'n/a'}</td>
                            <td className="py-4 px-6 text-gray-400 font-mono text-[10px]">{tx.reference || 'n/a'}</td>
                            <td className="py-4 px-6 text-gold-500 font-bold">₦{tx.amount.toLocaleString()}</td>
                            <td className="py-4 px-6 flex gap-2">
                              {tx.status === 'pending' ? (
                                <>
                                  <button onClick={() => handleApproveTransaction(tx)} className="px-2.5 py-1.5 rounded bg-green-600/10 border border-green-600/30 text-green-500 text-[10px] hover:bg-green-600 hover:text-white font-extrabold cursor-pointer transition-all active:scale-95">Approve</button>
                                  <button onClick={() => handleRejectTransaction(tx.id)} className="px-2.5 py-1.5 rounded bg-red-600/10 border border-red-500/30 text-red-500 text-[10px] hover:bg-red-600 hover:text-gray-900 font-extrabold cursor-pointer transition-all active:scale-95">Reject</button>
                                </>
                              ) : (
                                <span className={`inline-block rounded px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${
                                  tx.status === 'approved' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'
                                }`}>{tx.status}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* BOOST REQUESTS */}
            {activeTab === 'boosts' && (
              <div className="space-y-6 animate-fade-in">
                <div><h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">Boost Requests</h2><p className="text-[10px] text-gray-400 uppercase mt-0.5">Manage social media boosting requests</p></div>
                {boostRequests.length === 0 ? (
                  <div className="text-center p-12 bg-white border border-gray-200 rounded-xl text-gray-400 text-xs">No boost requests.</div>
                ) : (
                  <div className="space-y-4">
                    {boostRequests.map((br) => (
                      <div key={br.id} className="p-6 bg-white border border-gray-200 rounded-xl text-xs font-semibold space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-900 font-bold">{br.email}</span>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${br.status === 'Pending' ? 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20' : br.status === 'Approved' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>{br.status}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4 text-gray-500">
                          <div>Platform: <span className="text-gray-900">{br.social_media}</span></div>
                          <div>URL: <span className="text-gray-900 truncate">{br.account_url}</span></div>
                          <div>Likes: <span className="text-gray-900">{br.likes}</span></div>
                          <div>Followers: <span className="text-gray-900">{br.followers}</span></div>
                        </div>
                        {br.additional_notes && <div className="text-gray-400 italic">{br.additional_notes}</div>}
                        {br.status === 'Pending' && (
                          <div className="flex gap-2 pt-2">
                            <button onClick={() => handleBoostStatusUpdate(br.id, 'Approved')} className="px-3 py-1.5 rounded bg-green-600/10 border border-green-600/30 text-green-500 text-[10px] font-bold cursor-pointer hover:bg-green-600 hover:text-white transition-all">Approve</button>
                            <button onClick={() => handleBoostStatusUpdate(br.id, 'Rejected')} className="px-3 py-1.5 rounded bg-red-600/10 border border-red-600/30 text-red-500 text-[10px] font-bold cursor-pointer hover:bg-red-600 hover:text-white transition-all">Reject</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* DISPUTES */}
            {activeTab === 'disputes' && (
              <div className="space-y-6 animate-fade-in">
                <div><h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">Disputes Desk</h2><p className="text-[10px] text-gray-400 uppercase mt-0.5">Resolve support tickets</p></div>
                {disputes.length === 0 ? (
                  <div className="text-center p-12 bg-white border border-gray-200 rounded-xl text-gray-400 text-xs">No open tickets.</div>
                ) : (
                  <div className="space-y-6">
                    {disputes.map((ticket) => (
                      <div key={ticket.id} className="p-6 bg-white border border-gray-200 rounded-xl space-y-4 text-xs font-semibold">
                        <div className="flex items-center justify-between pb-3 border-b border-gray-200">
                          <span className="text-gray-400">Client: <strong className="text-gray-900">{ticket.email || 'Unknown'}</strong></span>
                          <span className="rounded bg-yellow-500/10 text-yellow-500 text-[9px] border border-yellow-500/20 px-2 py-0.5 uppercase font-bold">Open</span>
                        </div>
                        <div className="p-3 bg-gray-100 rounded border border-gray-200 text-gray-900 font-medium">{ticket.message}</div>
                        <div className="space-y-2 pt-2">
                          <label className="block text-gray-400 text-[9px] uppercase tracking-wider">RESPONSE</label>
                          <textarea value={currentTicketReply[ticket.id] || ''} onChange={(e) => setCurrentTicketReply(prev => ({ ...prev, [ticket.id]: e.target.value }))} placeholder="Type response..." rows={3} className="w-full rounded bg-gray-50 border border-gray-200 py-3 px-4 text-xs text-gray-900" />
                          <button onClick={() => handleResolveTicket(ticket.id)} className="px-4 py-2.5 bg-gold-600 hover:bg-gold-700 text-white font-extrabold uppercase text-[10px] rounded transition-all cursor-pointer active:scale-95">Resolve & Reply</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* CONFIG */}
            {activeTab === 'config' && (
              <div className="space-y-6 animate-fade-in max-w-xl">
                <div><h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">Payment Config</h2><p className="text-[10px] text-gray-400 uppercase mt-0.5">Bank details displayed on checkout</p></div>
                <form onSubmit={handleSaveConfig} className="bg-white p-8 border border-gray-200 rounded-xl space-y-5 text-xs font-semibold text-gray-600">
                  <div><label className="block text-gray-400 mb-2 uppercase">Bank Name</label><input type="text" value={cfgBank} onChange={(e) => setCfgBank(e.target.value)} placeholder="OPAY" className="w-full rounded bg-gray-50 border border-gray-300 py-3 px-4" /></div>
                  <div><label className="block text-gray-400 mb-2 uppercase">Account Number</label><input type="text" value={cfgNumber} onChange={(e) => setCfgNumber(e.target.value)} placeholder="7069681553" className="w-full rounded bg-gray-50 border border-gray-300 py-3 px-4" /></div>
                  <div><label className="block text-gray-400 mb-2 uppercase">Account Holder</label><input type="text" value={cfgHolder} onChange={(e) => setCfgHolder(e.target.value)} placeholder="Obiagwu Favour Chibuike" className="w-full rounded bg-gray-50 border border-gray-300 py-3 px-4" /></div>
                  <div><label className="block text-gray-400 mb-2 uppercase">Crypto Wallet</label><input type="text" value={cfgCrypto} onChange={(e) => setCfgCrypto(e.target.value)} placeholder="TRX Address..." className="w-full rounded bg-gray-50 border border-gray-300 py-3 px-4" /></div>
                  <button type="submit" disabled={configSubmitting} className="w-full rounded bg-gold-600 hover:bg-gold-700 py-3 text-xs font-bold uppercase text-white active:scale-95 transition-all cursor-pointer">{configSubmitting ? 'Saving...' : 'Save Configuration'}</button>
                </form>
              </div>
            )}

            {/* USERS */}
            {activeTab === 'users' && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div><h2 className="text-sm font-bold uppercase tracking-widest text-gold-500">User Management</h2><p className="text-[10px] text-gray-400 uppercase mt-0.5">Manage user profiles and access</p></div>
                  <div className="flex gap-2">
                    <input type="text" value={searchUserQuery} onChange={(e) => setSearchUserQuery(e.target.value)} placeholder="Search email..." className="rounded bg-white border border-gray-200 px-3 py-1.5 text-xs text-gray-900" />
                    <button onClick={fetchProfiles} className="px-3 py-1.5 rounded bg-gold-600 text-white text-xs font-black uppercase cursor-pointer hover:bg-gold-700 transition-all">Search</button>
                  </div>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                  <table className="w-full text-xs font-semibold">
                    <thead className="bg-gray-100 text-[10px] uppercase tracking-wider text-gray-400">
                      <tr><th className="py-4 px-6 text-left">Email</th><th className="py-4 px-6 text-left">Name</th><th className="py-4 px-6 text-left">Wallet</th><th className="py-4 px-6 text-left">Status</th><th className="py-4 px-6 text-left">Actions</th></tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 font-medium">
                      {profiles.map((p) => (
                        <tr key={p.id}>
                          <td className="py-4 px-6 text-gray-900 font-bold">{p.email}</td>
                          <td className="py-4 px-6 text-gray-500">{p.full_name || '—'}</td>
                          <td className="py-4 px-6 text-gold-500 font-extrabold">₦{(p.wallet_balance || 0).toLocaleString()}</td>
                          <td className="py-4 px-6">
                            <span className={`inline-block rounded px-2 py-0.5 text-[9px] uppercase font-black tracking-wider ${p.is_banned ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-green-500/10 text-green-500 border border-green-500/20'}`}>
                              {p.is_banned ? 'Suspended' : 'Active'}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <button onClick={() => handleProfileBanToggle(p)} className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${p.is_banned ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-red-600 text-white hover:bg-red-700'}`}>
                              {p.is_banned ? 'Unsuspend' : 'Suspend'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      <AnimatePresence>
        {editingListing && (
          <div className="fixed inset-0 z-50 bg-gray-900/80 flex items-center justify-center p-6 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="w-full max-w-lg rounded-xl border border-gold-600/30 bg-white p-8 space-y-6 shadow-2xl overflow-y-auto max-h-[85vh]">
              <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <h3 className="font-extrabold text-gold-500 text-sm tracking-wider uppercase">Edit Listing</h3>
                <button onClick={() => setEditingListing(null)} className="text-gray-500 hover:text-gray-900 cursor-pointer"><X className="h-5 w-5" /></button>
              </div>
              <div className="space-y-4 text-xs font-semibold">
                <div><label className="block text-gray-400 mb-1">Title</label><input type="text" value={editForm.title || ''} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none focus:border-gold-500 text-gray-900" /></div>
                <div><label className="block text-gray-400 mb-1">Platform</label>
                  <select value={editForm.platform || ''} onChange={(e) => setEditForm({ ...editForm, platform: e.target.value })} className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none focus:border-gold-500 text-gray-900">
                    {['Facebook','Instagram','TikTok','YouTube','Twitter / X','Netflix','Spotify','VPN'].map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div><label className="block text-gray-400 mb-1">Price (NGN)</label><input type="number" value={editForm.price || 0} onChange={(e) => setEditForm({ ...editForm, price: parseFloat(e.target.value) || 0 })} className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none focus:border-gold-500 text-gold-500" /></div>
                <div><label className="block text-gray-400 mb-1">Image URL</label><input type="url" value={editForm.preview_image || ''} onChange={(e) => setEditForm({ ...editForm, preview_image: e.target.value || null })} className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none focus:border-gold-500 text-gray-900" /></div>
                <div><label className="block text-gray-400 mb-1">Description</label><textarea value={editForm.description || ''} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={3} className="w-full rounded bg-gray-50 border border-gray-300 py-2.5 px-3 focus:outline-none focus:border-gold-500 text-gray-900 resize-none" /></div>
                <div className="border-t border-gray-200 pt-4">
                  <p className="text-[9px] font-black uppercase text-amber-500 tracking-wider mb-3">Vault Data</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div><label className="block text-gray-400 mb-1">Username</label><input type="text" value={editForm.account_username || ''} onChange={(e) => setEditForm({ ...editForm, account_username: e.target.value || null })} className="w-full rounded bg-gray-50 border border-gray-300 py-2 px-3 text-xs text-gray-900" /></div>
                    <div><label className="block text-gray-400 mb-1">Password</label><input type="text" value={editForm.account_password || ''} onChange={(e) => setEditForm({ ...editForm, account_password: e.target.value || null })} className="w-full rounded bg-gray-50 border border-gray-300 py-2 px-3 text-xs text-gray-900" /></div>
                  </div>
                  <div className="mt-3"><label className="block text-gray-400 mb-1">Backup Codes</label><textarea value={editForm.backup_codes || ''} onChange={(e) => setEditForm({ ...editForm, backup_codes: e.target.value || null })} rows={2} className="w-full rounded bg-gray-50 border border-gray-300 py-2 px-3 text-xs text-gray-900 resize-none" /></div>
                  <div className="mt-3"><label className="block text-gray-400 mb-1">Secret Notes</label><textarea value={editForm.secret_notes || ''} onChange={(e) => setEditForm({ ...editForm, secret_notes: e.target.value || null })} rows={2} className="w-full rounded bg-gray-50 border border-gray-300 py-2 px-3 text-xs text-gray-900 resize-none" /></div>
                </div>
              </div>
              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button onClick={handleEditSave} className="flex-1 rounded bg-gold-600 hover:bg-gold-700 py-3 text-xs font-bold uppercase text-white transition-all cursor-pointer">Save Changes</button>
                <button onClick={() => setEditingListing(null)} className="flex-1 rounded bg-gray-200 hover:bg-gray-300 py-3 text-xs font-bold uppercase text-gray-900 transition-all cursor-pointer">Cancel</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
