export interface DigitalListing {
  id: number;
  platform: string;
  title: string;
  price: number;
  preview_image?: string | null;
  description?: string | null;
  account_age?: string | null;
  followers_count?: string | null;
  likes_count?: string | null;
  engagement_rate?: string | null;
  monetization_status?: string | null;
  can_create_pages?: string | null;
  region?: string | null;
  linked_email_status?: string | null;
  recovery_status?: string | null;
  listing_status: 'available' | 'reserved' | 'pending_payment' | 'pending_approval' | 'sold' | 'delivered' | 'locked';
  published: boolean;
  stock: number;
  sold_count: number;
  edited: boolean;
  edited_at?: string | null;
  account_username?: string | null;
  account_password?: string | null;
  recovery_email?: string | null;
  recovery_password?: string | null;
  backup_codes?: string | null;
  token_strings?: string | null;
  cookie_payloads?: string | null;
  session_data?: string | null;
  private_links?: string | null;
  secret_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: number;
  user_id?: string;
  buyer_id?: string;
  listing_id?: number | null;
  amount: number;
  description?: string;
  status: 'pending' | 'approved' | 'rejected';
  reference?: string | null;
  created_at: string;
  updated_at: string;
  email?: string | null;
  approved_at?: string | null;
}

export interface DeliveryVault {
  id: number;
  listing_id: number;
  buyer_id?: string | null;
  transaction_id?: number | null;
  status: 'released' | 'locked';
  released_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportDispute {
  id: number;
  user_id?: string;
  email?: string | null;
  subject?: string | null;
  message: string;
  status: 'open' | 'resolved';
  admin_response?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SystemConfig {
  id: number;
  bank_name?: string | null;
  account_number?: string | null;
  account_holder_name?: string | null;
  crypto_wallet_address?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name?: string | null;
  wallet_balance: number;
  is_banned: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface BoostRequest {
  id: number;
  user_id: string;
  email: string;
  account_url: string;
  social_media: string;
  likes: number;
  followers: number;
  additional_notes?: string | null;
  status: string;
  created_at: string;
}

export interface PurchaseLog {
  id: number;
  user_id: string;
  inventory_id?: number;
  listing_id?: number;
  order_id?: number;
  order_number?: string;
  title: string;
  category?: string;
  platform?: string;
  price: number;
  status: string;
  email_credential?: string;
  password_credential?: string;
  recovery_email?: string;
  recovery_password?: string;
  backup_codes?: string;
  token_strings?: string;
  cookie_payloads?: string;
  session_data?: string;
  private_links?: string;
  additional_details?: string;
  purchased_at: string;
}

export interface Admin {
  id: string;
  username: string;
  email?: string | null;
  role: 'superadmin' | 'admin' | 'moderator';
  is_active: boolean;
  last_login?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Inventory {
  id: number;
  listing_id: number;
  total_stock: number;
  available_stock: number;
  reserved_stock: number;
  low_stock_threshold: number;
  is_out_of_stock: boolean;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: string;
  email?: string;
  status: 'pending' | 'paid' | 'completed' | 'cancelled' | 'refunded';
  total_amount: number;
  payment_method?: string;
  payment_reference?: string;
  paid_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  listing_id: number;
  title?: string;
  platform?: string;
  price: number;
  quantity: number;
  created_at: string;
}

export interface Payment {
  id: number;
  order_id?: number | null;
  user_id: string;
  amount: number;
  currency: string;
  method: 'bank_transfer' | 'card' | 'crypto' | 'wallet';
  status: 'pending' | 'verified' | 'failed' | 'refunded';
  reference?: string;
  verified_at?: string | null;
  metadata?: any;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: number;
  listing_id: number;
  user_id: string;
  rating: number;
  comment?: string;
  is_approved: boolean;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: number;
  user_id?: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message?: string;
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface ActivityLog {
  id: number;
  user_id?: string;
  admin_id?: string;
  action: string;
  entity_type?: string;
  entity_id?: string;
  details?: any;
  ip_address?: string;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SiteSetting {
  id: number;
  key: string;
  value: any;
  description?: string;
  updated_at: string;
}

export interface AuditLog {
  id: number;
  admin_id?: string;
  action: string;
  table_name?: string;
  record_id?: string;
  old_values?: any;
  new_values?: any;
  ip_address?: string;
  created_at: string;
}

export interface DashboardStats {
  total_users: number;
  total_orders: number;
  total_revenue: number;
  total_listings_published: number;
  total_inventory: number;
  recent_purchases: number;
  pending_orders: number;
  pending_disputes: number;
}
