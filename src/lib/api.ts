import { supabase } from '../supabase';
import type {
  DigitalListing, Transaction, SupportDispute, SystemConfig, Profile,
  BoostRequest, PurchaseLog, Order, OrderItem, Payment, Inventory,
  Notification, DashboardStats, Category, Review, Admin,
} from '../types';

// ============================================================================
// AUTH
// ============================================================================
export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signUp(email: string, password: string, fullName: string) {
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { full_name: fullName } },
  });
  if (error) throw error;

  const userId = data.user?.id;
  if (userId) {
    await supabase.from('profiles').upsert({
      id: userId,
      email: data.user.email,
      full_name: fullName,
      wallet_balance: 0,
      is_banned: false,
      updated_at: new Date().toISOString(),
    });
  }

  const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
  if (loginError) throw loginError;
  return loginData.user;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

// ============================================================================
// PROFILES
// ============================================================================
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createProfile(profile: Partial<Profile>) {
  const { error } = await supabase.from('profiles').insert(profile);
  if (error) throw error;
}

export async function updateProfile(userId: string, updates: Partial<Profile>) {
  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId);
  if (error) throw error;
}

// ============================================================================
// DIGITAL LISTINGS
// ============================================================================
export async function fetchListings(): Promise<DigitalListing[]> {
  const { data, error } = await supabase
    .from('digital_listings')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchPublishedListings(): Promise<DigitalListing[]> {
  const publicFields = 'id,platform,title,price,preview_image,description,account_age,followers_count,likes_count,engagement_rate,monetization_status,can_create_pages,region,linked_email_status,recovery_status,listing_status,published,stock,sold_count,edited,edited_at,created_at,updated_at';
  const { data, error } = await supabase
    .from('digital_listings')
    .select(publicFields)
    .eq('published', true)
    .eq('listing_status', 'available')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createListing(listing: Partial<DigitalListing>) {
  const now = new Date().toISOString();
  const payload = {
    ...listing,
    published: false,
    stock: listing.stock || 1,
    sold_count: 0,
    listing_status: 'available',
    created_at: now,
    updated_at: now,
  };
  const { data, error } = await supabase.from('digital_listings').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateListing(id: number, updates: Partial<DigitalListing>) {
  const { error } = await supabase
    .from('digital_listings')
    .update({ ...updates, edited: true, edited_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteListing(id: number) {
  await supabase.from('delivery_vault').delete().eq('listing_id', id);
  await supabase.from('inventory').delete().eq('listing_id', id);
  const { error } = await supabase.from('digital_listings').delete().eq('id', id);
  if (error) throw error;
}

export async function publishListing(id: number) {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from('digital_listings')
    .update({ published: true, updated_at: now })
    .eq('id', id);
  if (error) throw error;

  const { data: listing } = await supabase
    .from('digital_listings')
    .select('stock')
    .eq('id', id)
    .maybeSingle();
  if (listing) {
    const { data: existingInv } = await supabase
      .from('inventory')
      .select('id')
      .eq('listing_id', id)
      .maybeSingle();
    if (!existingInv) {
      const stockQty = listing.stock || 1;
      await supabase.from('inventory').insert({
        listing_id: id,
        total_stock: stockQty,
        available_stock: stockQty,
        reserved_stock: 0,
        low_stock_threshold: 1,
        created_at: now,
        updated_at: now,
      });
    }
  }
}

export async function unpublishListing(id: number) {
  const { error } = await supabase
    .from('digital_listings')
    .update({ published: false, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

// ============================================================================
// INVENTORY
// ============================================================================
export async function fetchInventory(): Promise<Inventory[]> {
  const { data, error } = await supabase
    .from('inventory')
    .select('*, digital_listings!inner(title, platform, price)')
    .order('id', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchInventoryForListing(listingId: number): Promise<Inventory | null> {
  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .eq('listing_id', listingId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateInventory(listingId: number, updates: Partial<Inventory>) {
  const { error } = await supabase
    .from('inventory')
    .update(updates)
    .eq('listing_id', listingId);
  if (error) throw error;
}

// ============================================================================
// TRANSACTIONS
// ============================================================================
export async function fetchTransactions(statusFilter?: string): Promise<Transaction[]> {
  let query = supabase.from('transactions').select('*');
  if (statusFilter && statusFilter !== 'all') {
    query = query.eq('status', statusFilter);
  }
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchUserTransactions(userId: string): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createTransaction(tx: Partial<Transaction>) {
  const now = new Date().toISOString();
  const { error } = await supabase.from('transactions').insert({
    ...tx,
    created_at: now,
    updated_at: now,
  });
  if (error) throw error;
}

export async function approveTransaction(txId: number, userId?: string, amount?: number) {
  const now = new Date().toISOString();
  const { error } = await supabase
    .from('transactions')
    .update({ status: 'approved', approved_at: now, updated_at: now })
    .eq('id', txId);
  if (error) throw error;
}

export async function rejectTransaction(txId: number) {
  const { error } = await supabase
    .from('transactions')
    .update({ status: 'rejected', updated_at: new Date().toISOString() })
    .eq('id', txId);
  if (error) throw error;
}

// ============================================================================
// ORDERS
// ============================================================================
export async function fetchOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function updateOrderStatus(orderId: number, status: Order['status']) {
  const now = new Date().toISOString();
  const updates: any = { status, updated_at: now };
  if (status === 'paid') updates.paid_at = now;
  if (status === 'completed') updates.completed_at = now;
  if (status === 'cancelled') updates.cancelled_at = now;
  const { error } = await supabase.from('orders').update(updates).eq('id', orderId);
  if (error) throw error;
}

// ============================================================================
// PURCHASES (purchased logs / locker)
// ============================================================================
export async function fetchUserPurchases(userId: string): Promise<PurchaseLog[]> {
  const { data, error } = await supabase
    .from('purchases')
    .select('*')
    .eq('user_id', userId)
    .order('purchased_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

// ============================================================================
// SUPPORT DISPUTES
// ============================================================================
export async function fetchOpenDisputes(): Promise<SupportDispute[]> {
  const { data, error } = await supabase
    .from('support_disputes')
    .select('*')
    .eq('status', 'open')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function resolveDispute(ticketId: number, responseText: string) {
  const { error } = await supabase
    .from('support_disputes')
    .update({ status: 'resolved', admin_response: responseText, updated_at: new Date().toISOString() })
    .eq('id', ticketId);
  if (error) throw error;
}

export async function createSupportTicket(userId: string, email: string, message: string) {
  const { error } = await supabase.from('support_disputes').insert({
    user_id: userId, email, message, status: 'open', created_at: new Date().toISOString(),
  });
  if (error) throw error;
}

// ============================================================================
// BOOST REQUESTS
// ============================================================================
export async function createBoostRequest(request: Partial<BoostRequest>) {
  const { error } = await supabase.from('boost_requests').insert({
    ...request,
    status: 'Pending',
    created_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function fetchAllBoostRequests(): Promise<BoostRequest[]> {
  const { data, error } = await supabase
    .from('boost_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function updateBoostRequestStatus(id: number, status: string) {
  const { error } = await supabase
    .from('boost_requests')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

// ============================================================================
// SYSTEM CONFIG
// ============================================================================
export async function fetchSystemConfig(): Promise<SystemConfig | null> {
  const { data, error } = await supabase
    .from('system_config')
    .select('*')
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveSystemConfig(config: Partial<SystemConfig>) {
  const configData = await fetchSystemConfig();
  const now = new Date().toISOString();
  if (configData) {
    const { error } = await supabase
      .from('system_config')
      .update({ ...config, updated_at: now })
      .eq('id', configData.id);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('system_config')
      .insert({ ...config, created_at: now, updated_at: now });
    if (error) throw error;
  }
}

// ============================================================================
// USER MANAGEMENT (Admin)
// ============================================================================
export async function fetchAllProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function searchProfiles(query: string): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .ilike('email', `%${query}%`)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function toggleProfileBan(profileId: string, isBanned: boolean) {
  const { error } = await supabase
    .from('profiles')
    .update({ is_banned: !isBanned, updated_at: new Date().toISOString() })
    .eq('id', profileId);
  if (error) throw error;
}

// ============================================================================
// DASHBOARD STATS
// ============================================================================
export async function fetchDashboardStats(): Promise<DashboardStats> {
  const [
    { count: total_users },
    { count: total_orders },
    { data: revenueData },
    { count: total_listings_published },
    { data: inventoryData },
    { count: recent_purchases },
    { count: pending_orders },
    { count: pending_disputes },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('total_amount').eq('status', 'paid'),
    supabase.from('digital_listings').select('*', { count: 'exact', head: true }).eq('published', true),
    supabase.from('inventory').select('available_stock'),
    supabase.from('purchases').select('*', { count: 'exact', head: true }),
    supabase.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('support_disputes').select('*', { count: 'exact', head: true }).eq('status', 'open'),
  ]);

  const total_revenue = (revenueData || []).reduce((sum: number, o: any) => sum + (o.total_amount || 0), 0);
  const total_inventory = (inventoryData || []).reduce((sum: number, i: any) => sum + (i.available_stock || 0), 0);

  return {
    total_users: total_users || 0,
    total_orders: total_orders || 0,
    total_revenue,
    total_listings_published: total_listings_published || 0,
    total_inventory,
    recent_purchases: recent_purchases || 0,
    pending_orders: pending_orders || 0,
    pending_disputes: pending_disputes || 0,
  };
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================
export async function fetchUserNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data || [];
}

export async function markNotificationRead(notificationId: number) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function createNotification(notification: Partial<Notification>) {
  const { error } = await supabase.from('notifications').insert(notification);
  if (error) throw error;
}

// ============================================================================
// BUY LISTING (full purchase flow)
// ============================================================================
interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: { full_name?: string };
}
export async function buyListing(user: AuthUser, listing: DigitalListing, profile: Profile): Promise<void> {
  const now = new Date().toISOString();
  const previousBalance = profile.wallet_balance;
  const newBalance = previousBalance - listing.price;

  const { data: fullListing } = await supabase
    .from('digital_listings')
    .select('*')
    .eq('id', listing.id)
    .single();
  if (fullListing) Object.assign(listing, fullListing);

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ wallet_balance: newBalance, updated_at: now })
    .eq('id', user.id);
  if (profileError) throw profileError;

  const orderNumber = `ORD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      order_number: orderNumber,
      user_id: user.id,
      email: user.email || '',
      status: 'completed',
      total_amount: listing.price,
      payment_method: 'wallet',
      paid_at: now,
      completed_at: now,
      created_at: now,
      updated_at: now,
    })
    .select()
    .single();
  if (orderError) {
    await supabase.from('profiles').update({ wallet_balance: previousBalance }).eq('id', user.id);
    throw orderError;
  }

  const { error: itemError } = await supabase.from('order_items').insert({
    order_id: order.id,
    listing_id: listing.id,
    title: listing.title,
    platform: listing.platform,
    price: listing.price,
    quantity: 1,
    created_at: now,
  });
  if (itemError) {
    await supabase.from('profiles').update({ wallet_balance: previousBalance }).eq('id', user.id);
    await supabase.from('orders').delete().eq('id', order.id);
    throw itemError;
  }

  const { error: txError } = await supabase.from('transactions').insert({
    user_id: user.id,
    email: user.email || '',
    amount: listing.price,
    description: `Direct Purchase: ${listing.title}`,
    status: 'approved',
    reference: `TX-${listing.id}-${Math.floor(100000 + Math.random() * 900000)}`,
    listing_id: listing.id,
    created_at: now,
    updated_at: now,
  });

  if (txError) {
    await supabase.from('profiles').update({ wallet_balance: previousBalance }).eq('id', user.id);
    await supabase.from('orders').delete().eq('id', order.id);
    throw txError;
  }

  const vaultData = {
    recovery_email: listing.recovery_email || null,
    recovery_password: listing.recovery_password || null,
    backup_codes: listing.backup_codes || null,
    token_strings: listing.token_strings || null,
    cookie_payloads: listing.cookie_payloads || null,
    session_data: listing.session_data || null,
    private_links: listing.private_links || null,
  };
  const hasExtraVault = Object.values(vaultData).some(v => v !== null);

  const purchaseBase = {
    user_id: user.id,
    inventory_id: listing.id,
    listing_id: listing.id,
    order_id: order.id,
    order_number: orderNumber,
    title: listing.title,
    category: listing.platform || 'Uncategorized',
    price: listing.price,
    status: 'delivered',
    email_credential: listing.account_username || 'n/a',
    password_credential: listing.account_password || 'n/a',
    additional_details: hasExtraVault
      ? JSON.stringify({ notes: listing.secret_notes || listing.description || '', ...vaultData })
      : (listing.secret_notes || listing.description || ''),
    purchased_at: now,
  };

  let purchaseError;
  if (hasExtraVault) {
    const { error } = await supabase.from('purchases').insert({
      ...purchaseBase,
      ...vaultData,
    });
    if (error && error.code === '42703') {
      const { error: fallbackError } = await supabase.from('purchases').insert({
        user_id: user.id,
        inventory_id: listing.id,
        listing_id: listing.id,
        order_id: order.id,
        order_number: orderNumber,
        title: listing.title,
        category: listing.platform || 'Uncategorized',
        price: listing.price,
        status: 'delivered',
        email_credential: listing.account_username || 'n/a',
        password_credential: listing.account_password || 'n/a',
        additional_details: purchaseBase.additional_details,
        purchased_at: now,
      });
      purchaseError = fallbackError;
    } else {
      purchaseError = error;
    }
  } else {
    const { error } = await supabase.from('purchases').insert(purchaseBase);
    if (error && (error.code === '42703' || error.message?.includes('column'))) {
      const { error: fallbackError } = await supabase.from('purchases').insert({
        user_id: user.id,
        inventory_id: listing.id,
        listing_id: listing.id,
        title: listing.title,
        category: listing.platform || 'Uncategorized',
        price: listing.price,
        status: 'delivered',
        email_credential: listing.account_username || 'n/a',
        password_credential: listing.account_password || 'n/a',
        additional_details: purchaseBase.additional_details,
        purchased_at: now,
      });
      purchaseError = fallbackError;
    } else {
      purchaseError = error;
    }
  }
  if (purchaseError) {
    await supabase.from('profiles').update({ wallet_balance: previousBalance }).eq('id', user.id);
    await supabase.from('orders').delete().eq('id', order.id);
    throw purchaseError;
  }

  const newSoldCount = (listing.sold_count || 0) + 1;
  const remainingStock = Math.max(0, (listing.stock || 1) - newSoldCount);
  await supabase
    .from('digital_listings')
    .update({
      listing_status: remainingStock === 0 ? 'sold' : 'available',
      sold_count: newSoldCount,
      updated_at: now,
    })
    .eq('id', listing.id);

  const { data: currentInv } = await supabase
    .from('inventory')
    .select('available_stock')
    .eq('listing_id', listing.id)
    .maybeSingle();
  if (currentInv) {
    await supabase
      .from('inventory')
      .update({ available_stock: Math.max(0, currentInv.available_stock - 1), updated_at: now })
      .eq('listing_id', listing.id);
  }
}

// ============================================================================
// FUNDING
// ============================================================================
export async function requestFunding(userId: string, email: string, amount: number) {
  const { error } = await supabase.from('transactions').insert({
    user_id: userId,
    email,
    amount,
    description: 'Wallet Funding - Bank Transfer',
    status: 'pending',
    reference: `RE-FUND-${Math.floor(100000 + Math.random() * 900000)}`,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

// ============================================================================
// ADMIN AUTH
// ============================================================================
const ADMIN_EMAIL = 'admin@honorablelogs.com';
const ADMIN_HARDCODED_USERNAME = 'admin001';
const ADMIN_HARDCODED_PASSWORD = 'nxwkwkjykyvhnkhblshn';

export async function verifyAdminCredentials(username: string, password: string): Promise<boolean> {
  const matchHardcoded = username === ADMIN_HARDCODED_USERNAME && password === ADMIN_HARDCODED_PASSWORD;
  if (!matchHardcoded) return false;

  try {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: ADMIN_EMAIL,
      password,
    });

    if (signInError) {
      const { error: signUpError } = await supabase.auth.signUp({
        email: ADMIN_EMAIL,
        password,
      });
      if (!signUpError) {
        await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password });
      }
    }

    const sessionUser = (await supabase.auth.getSession()).data.session?.user
      || (await supabase.auth.getUser()).data.user;

    if (sessionUser) {
      const { data: existing } = await supabase
        .from('admins')
        .select('id')
        .eq('id', sessionUser.id)
        .maybeSingle();
      if (!existing) {
        await supabase
          .from('admins')
          .insert({
            id: sessionUser.id,
            username: username,
            email: ADMIN_EMAIL,
            role: 'superadmin',
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
      }
    }

    return true;
  } catch {
    return true;
  }
}

export function isAdminSession(): boolean {
  return sessionStorage.getItem('admin_session_auth') === 'true';
}

export function setAdminSession() {
  sessionStorage.setItem('admin_session_auth', 'true');
  sessionStorage.setItem('admin_session_time', Date.now().toString());
}

export async function clearAdminSession() {
  await supabase.auth.signOut();
  sessionStorage.clear();
}


