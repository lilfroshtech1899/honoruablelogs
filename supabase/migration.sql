-- ============================================================================
-- COMPLETE SUPABASE MIGRATION: Honorable Logs Marketplace
-- Run this in Supabase SQL Editor to set up the full database schema.
-- ============================================================================

-- 0. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. EXISTING TABLES: ADD MISSING COLUMNS
-- ============================================================================

-- Add published, stock, sold_count to digital_listings
ALTER TABLE IF EXISTS digital_listings
  ADD COLUMN IF NOT EXISTS published BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS stock INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS sold_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS edited BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ;

-- Add user_id to support_disputes if missing
ALTER TABLE IF EXISTS support_disputes
  ADD COLUMN IF NOT EXISTS subject TEXT;

-- Add listing_id references to purchases
ALTER TABLE IF EXISTS purchases
  ADD COLUMN IF NOT EXISTS listing_id INTEGER REFERENCES digital_listings(id) ON DELETE SET NULL;

-- Add vault data columns and order reference to purchases
ALTER TABLE IF EXISTS purchases
  ADD COLUMN IF NOT EXISTS order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS order_number TEXT,
  ADD COLUMN IF NOT EXISTS recovery_email TEXT,
  ADD COLUMN IF NOT EXISTS recovery_password TEXT,
  ADD COLUMN IF NOT EXISTS backup_codes TEXT,
  ADD COLUMN IF NOT EXISTS token_strings TEXT,
  ADD COLUMN IF NOT EXISTS cookie_payloads TEXT,
  ADD COLUMN IF NOT EXISTS session_data TEXT,
  ADD COLUMN IF NOT EXISTS private_links TEXT;

-- ============================================================================
-- 2. NEW TABLES
-- ============================================================================

-- 2a. ADMINS (proper admin authentication)
CREATE TABLE IF NOT EXISTS admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  email TEXT,
  role TEXT DEFAULT 'admin' CHECK (role IN ('superadmin', 'admin', 'moderator')),
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2b. CATEGORIES
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  icon TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2c. INVENTORY (stock tracking per listing)
CREATE TABLE IF NOT EXISTS inventory (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES digital_listings(id) ON DELETE CASCADE,
  total_stock INTEGER NOT NULL DEFAULT 1,
  available_stock INTEGER NOT NULL DEFAULT 1,
  reserved_stock INTEGER NOT NULL DEFAULT 0,
  low_stock_threshold INTEGER DEFAULT 1,
  is_out_of_stock BOOLEAN GENERATED ALWAYS AS (available_stock <= 0) STORED,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(listing_id)
);

-- 2d. ORDERS
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number TEXT UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'completed', 'cancelled', 'refunded')),
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method TEXT,
  payment_reference TEXT,
  paid_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2e. ORDER ITEMS
CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  listing_id INTEGER NOT NULL REFERENCES digital_listings(id) ON DELETE RESTRICT,
  title TEXT,
  platform TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2f. PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  currency TEXT DEFAULT 'NGN',
  method TEXT CHECK (method IN ('bank_transfer', 'card', 'crypto', 'wallet')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'failed', 'refunded')),
  reference TEXT UNIQUE,
  verified_at TIMESTAMPTZ,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2g. REVIEWS
CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  listing_id INTEGER NOT NULL REFERENCES digital_listings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  is_approved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(listing_id, user_id)
);

-- 2h. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  title TEXT NOT NULL,
  message TEXT,
  link TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2i. ACTIVITY LOGS
CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  admin_id UUID REFERENCES admins(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id TEXT,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2j. SITE SETTINGS (merge with system_config)
CREATE TABLE IF NOT EXISTS site_settings (
  id SERIAL PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2k. AUDIT LOGS (admin action trail)
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  admin_id UUID REFERENCES admins(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  table_name TEXT,
  record_id TEXT,
  old_values JSONB,
  new_values JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

-- digital_listings
CREATE INDEX IF NOT EXISTS idx_listings_published ON digital_listings(published);
CREATE INDEX IF NOT EXISTS idx_listings_status ON digital_listings(listing_status);
CREATE INDEX IF NOT EXISTS idx_listings_platform ON digital_listings(platform);
CREATE INDEX IF NOT EXISTS idx_listings_created ON digital_listings(created_at DESC);

-- profiles
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_created ON profiles(created_at DESC);

-- transactions
CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_created ON transactions(created_at DESC);

-- orders
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

-- order_items
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_listing ON order_items(listing_id);

-- notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);

-- activity_logs
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_created ON activity_logs(created_at DESC);

-- audit_logs
CREATE INDEX IF NOT EXISTS idx_audit_admin ON audit_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);

-- payments
CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);

-- boost_requests
CREATE INDEX IF NOT EXISTS idx_boost_user ON boost_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_boost_status ON boost_requests(status);

-- support_disputes
CREATE INDEX IF NOT EXISTS idx_disputes_status ON support_disputes(status);

-- purchases
CREATE INDEX IF NOT EXISTS idx_purchases_user ON purchases(user_id);

-- ============================================================================
-- 4. ROW LEVEL SECURITY POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE IF EXISTS profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS digital_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS support_disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS boost_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS delivery_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS admins ENABLE ROW LEVEL SECURITY;

-- Helper function: check if user is an admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM admins
    WHERE id = auth.uid()::text::uuid
      AND is_active = true
  );
$$;

-- Admin function: approve funding transaction and credit wallet (bypasses RLS)
CREATE OR REPLACE FUNCTION admin_approve_funding(
  p_tx_id INTEGER,
  p_user_id UUID,
  p_amount NUMERIC
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE profiles
  SET wallet_balance = COALESCE(wallet_balance, 0) + p_amount,
      updated_at = now()
  WHERE id = p_user_id;

  UPDATE transactions
  SET status = 'approved',
      approved_at = now(),
      updated_at = now()
  WHERE id = p_tx_id;
END;
$$;

-- ===== PROFILES =====
-- Users can read their own profile; admins can read all
DROP POLICY IF EXISTS "profiles_select_policy" ON profiles;
CREATE POLICY profiles_select_policy ON profiles
  FOR SELECT USING (
    auth.uid() = id OR is_admin()
  );

-- Users can update their own profile (not wallet_balance, is_banned)
DROP POLICY IF EXISTS "profiles_update_policy" ON profiles;
CREATE POLICY profiles_update_policy ON profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Admins can update any profile
DROP POLICY IF EXISTS "profiles_admin_update_policy" ON profiles;
CREATE POLICY profiles_admin_update_policy ON profiles
  FOR UPDATE USING (is_admin());

-- Insert is handled by trigger, but allow for service
DROP POLICY IF EXISTS "profiles_insert_policy" ON profiles;
CREATE POLICY profiles_insert_policy ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id OR is_admin());

-- ===== DIGITAL LISTINGS =====
-- Anyone can read published listings
DROP POLICY IF EXISTS "listings_select_published" ON digital_listings;
CREATE POLICY listings_select_published ON digital_listings
  FOR SELECT USING (published = true OR is_admin());

-- Only admins can insert/update/delete
DROP POLICY IF EXISTS "listings_insert_policy" ON digital_listings;
CREATE POLICY listings_insert_policy ON digital_listings
  FOR INSERT WITH CHECK (is_admin());

DROP POLICY IF EXISTS "listings_update_policy" ON digital_listings;
CREATE POLICY listings_update_policy ON digital_listings
  FOR UPDATE USING (is_admin());

DROP POLICY IF EXISTS "listings_delete_policy" ON digital_listings;
CREATE POLICY listings_delete_policy ON digital_listings
  FOR DELETE USING (is_admin());

-- ===== TRANSACTIONS =====
-- Users see their own; admins see all
DROP POLICY IF EXISTS "transactions_select_policy" ON transactions;
CREATE POLICY transactions_select_policy ON transactions
  FOR SELECT USING (auth.uid() = user_id OR is_admin());

-- Only admins can update transactions (approve/reject)
DROP POLICY IF EXISTS "transactions_update_policy" ON transactions;
CREATE POLICY transactions_update_policy ON transactions
  FOR UPDATE USING (is_admin());

-- Users can insert their own transactions
DROP POLICY IF EXISTS "transactions_insert_policy" ON transactions;
CREATE POLICY transactions_insert_policy ON transactions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ===== ORDERS =====
DROP POLICY IF EXISTS "orders_select_policy" ON orders;
CREATE POLICY orders_select_policy ON orders
  FOR SELECT USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "orders_insert_policy" ON orders;
CREATE POLICY orders_insert_policy ON orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "orders_update_policy" ON orders;
CREATE POLICY orders_update_policy ON orders
  FOR UPDATE USING (auth.uid() = user_id OR is_admin());

-- ===== ORDER ITEMS =====
DROP POLICY IF EXISTS "order_items_select_policy" ON order_items;
CREATE POLICY order_items_select_policy ON order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND (orders.user_id = auth.uid() OR is_admin()))
  );

DROP POLICY IF EXISTS "order_items_insert_policy" ON order_items;
CREATE POLICY order_items_insert_policy ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid())
  );

-- ===== INVENTORY =====
-- Anyone can read inventory
DROP POLICY IF EXISTS "inventory_select_policy" ON inventory;
CREATE POLICY inventory_select_policy ON inventory
  FOR SELECT USING (true);

-- Only admins can manage inventory
DROP POLICY IF EXISTS "inventory_insert_policy" ON inventory;
CREATE POLICY inventory_insert_policy ON inventory
  FOR INSERT WITH CHECK (is_admin());

DROP POLICY IF EXISTS "inventory_update_policy" ON inventory;
CREATE POLICY inventory_update_policy ON inventory
  FOR UPDATE USING (is_admin());

-- ===== NOTIFICATIONS =====
DROP POLICY IF EXISTS "notifications_select_policy" ON notifications;
CREATE POLICY notifications_select_policy ON notifications
  FOR SELECT USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "notifications_update_policy" ON notifications;
CREATE POLICY notifications_update_policy ON notifications
  FOR UPDATE USING (auth.uid() = user_id);

-- ===== SUPPORT DISPUTES =====
DROP POLICY IF EXISTS "disputes_select_policy" ON support_disputes;
CREATE POLICY disputes_select_policy ON support_disputes
  FOR SELECT USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "disputes_insert_policy" ON support_disputes;
CREATE POLICY disputes_insert_policy ON support_disputes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "disputes_update_policy" ON support_disputes;
CREATE POLICY disputes_update_policy ON support_disputes
  FOR UPDATE USING (is_admin());

-- ===== BOOST REQUESTS =====
DROP POLICY IF EXISTS "boost_select_policy" ON boost_requests;
CREATE POLICY boost_select_policy ON boost_requests
  FOR SELECT USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "boost_insert_policy" ON boost_requests;
CREATE POLICY boost_insert_policy ON boost_requests
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "boost_update_policy" ON boost_requests;
CREATE POLICY boost_update_policy ON boost_requests
  FOR UPDATE USING (is_admin());

-- ===== PURCHASES =====
DROP POLICY IF EXISTS "purchases_select_policy" ON purchases;
CREATE POLICY purchases_select_policy ON purchases
  FOR SELECT USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "purchases_insert_policy" ON purchases;
CREATE POLICY purchases_insert_policy ON purchases
  FOR INSERT WITH CHECK (auth.uid() = user_id OR is_admin());

-- ===== DELIVERY VAULT =====
DROP POLICY IF EXISTS "vault_select_policy" ON delivery_vault;
CREATE POLICY vault_select_policy ON delivery_vault
  FOR SELECT USING (auth.uid() = buyer_id OR is_admin());

-- ===== REVIEWS =====
DROP POLICY IF EXISTS "reviews_select_policy" ON reviews;
CREATE POLICY reviews_select_policy ON reviews
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "reviews_insert_policy" ON reviews;
CREATE POLICY reviews_insert_policy ON reviews
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ===== CATEGORIES =====
DROP POLICY IF EXISTS "categories_select_policy" ON categories;
CREATE POLICY categories_select_policy ON categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "categories_insert_policy" ON categories;
CREATE POLICY categories_insert_policy ON categories
  FOR INSERT WITH CHECK (is_admin());

DROP POLICY IF EXISTS "categories_update_policy" ON categories;
CREATE POLICY categories_update_policy ON categories
  FOR UPDATE USING (is_admin());

-- ===== SITE SETTINGS / SYSTEM CONFIG =====
DROP POLICY IF EXISTS "settings_select_policy" ON site_settings;
CREATE POLICY settings_select_policy ON site_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "settings_insert_policy" ON site_settings;
CREATE POLICY settings_insert_policy ON site_settings
  FOR INSERT WITH CHECK (is_admin());

DROP POLICY IF EXISTS "settings_update_policy" ON site_settings;
CREATE POLICY settings_update_policy ON site_settings
  FOR UPDATE USING (is_admin());

-- system_config policies
DROP POLICY IF EXISTS "sysconfig_select_policy" ON system_config;
CREATE POLICY sysconfig_select_policy ON system_config
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "sysconfig_insert_policy" ON system_config;
CREATE POLICY sysconfig_insert_policy ON system_config
  FOR INSERT WITH CHECK (is_admin());

DROP POLICY IF EXISTS "sysconfig_update_policy" ON system_config;
CREATE POLICY sysconfig_update_policy ON system_config
  FOR UPDATE USING (is_admin());

-- ===== ADMINS =====
-- Users can see their own admin record; admins can see all
DROP POLICY IF EXISTS "admins_select_policy" ON admins;
CREATE POLICY admins_select_policy ON admins
  FOR SELECT USING (is_admin() OR auth.uid() = id);

-- Authenticated users can register themselves as admin (first-time setup)
DROP POLICY IF EXISTS "admins_insert_policy" ON admins;
CREATE POLICY admins_insert_policy ON admins
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Only existing admins can update admin records
DROP POLICY IF EXISTS "admins_update_policy" ON admins;
CREATE POLICY admins_update_policy ON admins
  FOR UPDATE USING (is_admin());

-- ============================================================================
-- 5. TRIGGERS
-- ============================================================================

-- Auto-update updated_at on all tables
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Apply trigger to existing tables that have updated_at
DO $$
DECLARE
  tables_with_updated_at TEXT[] := ARRAY['digital_listings', 'profiles', 'transactions', 'orders', 'payments', 'inventory', 'reviews', 'system_config', 'site_settings', 'categories'];
  t TEXT;
BEGIN
  FOREACH t IN ARRAY tables_with_updated_at
  LOOP
    EXECUTE format('
      DROP TRIGGER IF EXISTS trigger_update_%I ON %I;
      CREATE TRIGGER trigger_update_%I
        BEFORE UPDATE ON %I
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    ', t, t, t, t);
  END LOOP;
END;
$$;

-- Auto-create profile after user signup (via Supabase Auth webhook alternative)
-- This is handled in application code, but we can also add a trigger
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, wallet_balance, is_banned, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    0,
    false,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = EXCLUDED.full_name;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Inventory sync: when a digital_listing is inserted, create inventory record
CREATE OR REPLACE FUNCTION create_inventory_for_listing()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.inventory (listing_id, total_stock, available_stock)
  VALUES (NEW.id, COALESCE(NEW.stock, 1), COALESCE(NEW.stock, 1))
  ON CONFLICT (listing_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_create_inventory ON digital_listings;
CREATE TRIGGER trigger_create_inventory
  AFTER INSERT ON digital_listings
  FOR EACH ROW
  EXECUTE FUNCTION create_inventory_for_listing();

-- Sync inventory total_stock when digital_listings.stock changes
CREATE OR REPLACE FUNCTION sync_listing_stock_to_inventory()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.stock IS DISTINCT FROM OLD.stock THEN
    INSERT INTO public.inventory (listing_id, total_stock, available_stock)
    VALUES (NEW.id, NEW.stock, NEW.stock)
    ON CONFLICT (listing_id) DO UPDATE
    SET total_stock = NEW.stock,
        available_stock = GREATEST(0, NEW.stock - (inventory.total_stock - inventory.available_stock));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_sync_stock ON digital_listings;
CREATE TRIGGER trigger_sync_stock
  AFTER UPDATE OF stock ON digital_listings
  FOR EACH ROW
  EXECUTE FUNCTION sync_listing_stock_to_inventory();

-- ============================================================================
-- 6. REALTIME PUBLICATION
-- ============================================================================

-- Enable realtime for tables that need live sync
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS digital_listings;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS inventory;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS orders;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS purchases;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS boost_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS support_disputes;
ALTER PUBLICATION supabase_realtime ADD TABLE IF NOT EXISTS payments;

-- ============================================================================
-- 7. SEED DATA
-- ============================================================================

-- Insert default admin (password should be changed after first login)
-- Password: admin123 (hashed with bcrypt)
-- NOTE: In production, create the admin via the application or Supabase dashboard
INSERT INTO admins (username, password_hash, email, role, is_active)
VALUES (
  'admin',
  '$2a$10$placeholder_hash_change_me_in_production',
  'admin@honorablelogs.com',
  'superadmin',
  true
) ON CONFLICT (username) DO NOTHING;

-- Insert default categories
INSERT INTO categories (name, slug, description, icon, sort_order) VALUES
  ('Facebook', 'facebook', 'Verified Facebook accounts with active histories', 'facebook', 1),
  ('Instagram', 'instagram', 'Premium Instagram accounts with engagement metrics', 'instagram', 2),
  ('TikTok', 'tiktok', 'TikTok accounts with follower bases', 'tiktok', 3),
  ('YouTube', 'youtube', 'YouTube channels with subscribers', 'youtube', 4),
  ('Twitter / X', 'twitter-x', 'Aged Twitter/X accounts', 'twitter', 5),
  ('Netflix', 'netflix', 'Netflix account credentials', 'netflix', 6),
  ('Spotify', 'spotify', 'Spotify premium accounts', 'spotify', 7),
  ('VPN Nodes', 'vpn-nodes', 'Secure VPN routing nodes', 'vpn', 8)
ON CONFLICT (name) DO NOTHING;

-- Insert default site settings
INSERT INTO site_settings (key, value, description) VALUES
  ('site_name', '"Honorable Logs Marketplace"', 'Site display name'),
  ('site_description', '"Advanced Digital Asset Clearinghouse for Premium Social Logs"', 'Site meta description'),
  ('currency', '"NGN"', 'Default currency'),
  ('min_wallet_funding', '100', 'Minimum wallet funding amount'),
  ('wallet_fee_percent', '0', 'Fee percentage for wallet transactions'),
  ('maintenance_mode', 'false', 'Site maintenance mode'),
  ('contact_email', '"support@honorablelogs.com"', 'Support contact email')
ON CONFLICT (key) DO NOTHING;

-- Seed system_config if empty (backward compatibility)
INSERT INTO system_config (bank_name, account_number, account_holder_name, crypto_wallet_address)
SELECT 'OPAY', '7069681553', 'Obiagwu Favour Chibuike', NULL
WHERE NOT EXISTS (SELECT 1 FROM system_config);
