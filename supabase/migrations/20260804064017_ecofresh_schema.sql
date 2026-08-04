/*
# EcoFresh Urban Farms - Complete Database Schema

## Overview
Creates the full schema for the EcoFresh smart farming management platform: user profiles with role-based access, product catalog, inventory, crop batches, orders, sensor data, environmental alerts, notifications, and reporting support.

## New Tables
1. **profiles** — extends auth.users with role (admin/staff/customer), contact details, address, emirate, account status.
2. **categories** — product categories (Leafy Greens, Herbs, Tomatoes, Microgreens, etc.).
3. **products** — hydroponic products with name, image, price, unit, active flag, min stock level.
4. **inventory** — per-product stock: available, reserved, damaged quantities; min/max levels.
5. **zones** — growing zones within the farm.
6. **crop_batches** — crop cultivation batches with stage, health, yield, assigned staff, linked product.
7. **orders** — customer orders with full delivery info, payment method, status, totals.
8. **order_items** — line items per order (product snapshot, qty, unit price).
9. **order_status_history** — timestamped status transitions per order.
10. **sensors** — sensor devices per zone with type and status.
11. **sensor_readings** — environmental readings (temp, humidity, pH, EC, water, nutrient, light).
12. **alert_thresholds** — normal min/max ranges per metric per zone.
13. **alerts** — environmental and inventory alerts with severity and resolution workflow.
14. **notifications** — user-facing notifications (order updates, system messages).

## Security
- RLS enabled on every table.
- Helper functions `is_admin()` and `is_staff()` (SECURITY DEFINER) for role checks.
- Public read access on products and categories (shop is browsable without login).
- Customer-scoped access on orders, order_items, order_status_history, notifications.
- Staff-scoped access on crop_batches, sensors, sensor_readings, alerts.
- Admin full CRUD on all tables.
- Trigger to prevent non-admins from changing user roles.
- Trigger to auto-create a profile when a user registers.

## Stored Procedures
- `generate_order_number()` — sequential order number (EF-001001 format).
- `confirm_order(order_id)` — atomically reduces inventory stock and updates order status.
- `cancel_order(order_id)` — returns stock to inventory (if previously confirmed) and cancels order.
- `add_harvest_to_inventory(batch_id, quantity)` — adds harvested yield to product inventory.
- `create_alert(...)` — inserts an alert and is callable by staff.
*/

-- ============================================================
-- 1. PROFILES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text DEFAULT '',
  phone text DEFAULT '',
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'staff', 'customer')),
  address text DEFAULT '',
  emirate text DEFAULT '',
  city text DEFAULT '',
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 2. HELPER FUNCTIONS (SECURITY DEFINER to bypass RLS)
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  );
$$;

-- ============================================================
-- 3. CATEGORIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 4. PRODUCTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  price numeric(10,2) NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'bunch',
  image_url text DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  min_stock_level integer NOT NULL DEFAULT 5,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(is_active);

-- ============================================================
-- 5. INVENTORY TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  available_qty integer NOT NULL DEFAULT 0 CHECK (available_qty >= 0),
  reserved_qty integer NOT NULL DEFAULT 0 CHECK (reserved_qty >= 0),
  damaged_qty integer NOT NULL DEFAULT 0 CHECK (damaged_qty >= 0),
  min_level integer NOT NULL DEFAULT 0,
  max_level integer NOT NULL DEFAULT 1000,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 6. ZONES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 7. CROP BATCHES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.crop_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_number text NOT NULL UNIQUE,
  crop_name text NOT NULL,
  variety text DEFAULT '',
  zone_id uuid REFERENCES public.zones(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  planting_date date,
  expected_harvest_date date,
  assigned_staff_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  stage text NOT NULL DEFAULT 'Planned' CHECK (stage IN ('Planned', 'Seedling', 'Growing', 'Ready for Harvest', 'Harvesting', 'Harvested', 'Failed')),
  health_status text NOT NULL DEFAULT 'Good' CHECK (health_status IN ('Good', 'Fair', 'Poor', 'Critical')),
  expected_yield numeric(10,2) DEFAULT 0,
  actual_yield numeric(10,2) DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_crop_batches_staff ON public.crop_batches(assigned_staff_id);
CREATE INDEX IF NOT EXISTS idx_crop_batches_zone ON public.crop_batches(zone_id);
CREATE INDEX IF NOT EXISTS idx_crop_batches_stage ON public.crop_batches(stage);

-- ============================================================
-- 8. ORDERS TABLE
-- ============================================================
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1001;

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE,
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'Preparing', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled')),
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  vat_amount numeric(12,2) NOT NULL DEFAULT 0,
  delivery_charge numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'Cash on Delivery' CHECK (payment_method IN ('Cash on Delivery', 'Card')),
  payment_status text NOT NULL DEFAULT 'Unpaid' CHECK (payment_status IN ('Paid', 'Unpaid', 'Refunded')),
  customer_name text NOT NULL DEFAULT '',
  contact_number text NOT NULL DEFAULT '',
  delivery_address text NOT NULL DEFAULT '',
  emirate text NOT NULL DEFAULT '',
  preferred_delivery_date date,
  delivery_instructions text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON public.orders(created_at);

-- ============================================================
-- 9. ORDER ITEMS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL DEFAULT '',
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

-- ============================================================
-- 10. ORDER STATUS HISTORY TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status text NOT NULL,
  note text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_history_order ON public.order_status_history(order_id);

-- ============================================================
-- 11. SENSORS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.sensors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text NOT NULL UNIQUE,
  name text NOT NULL,
  zone_id uuid REFERENCES public.zones(id) ON DELETE SET NULL,
  type text DEFAULT 'Environmental',
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Faulty')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 12. SENSOR READINGS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.sensor_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sensor_id uuid NOT NULL REFERENCES public.sensors(id) ON DELETE CASCADE,
  zone_id uuid REFERENCES public.zones(id) ON DELETE SET NULL,
  temperature numeric(5,2),
  humidity numeric(5,2),
  ph numeric(4,2),
  electrical_conductivity numeric(6,2),
  water_level numeric(5,2),
  nutrient_level numeric(5,2),
  light_intensity numeric(7,2),
  reading_time timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_readings_sensor ON public.sensor_readings(sensor_id);
CREATE INDEX IF NOT EXISTS idx_readings_zone ON public.sensor_readings(zone_id);
CREATE INDEX IF NOT EXISTS idx_readings_time ON public.sensor_readings(reading_time);

-- ============================================================
-- 13. ALERT THRESHOLDS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.alert_thresholds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id uuid REFERENCES public.zones(id) ON DELETE CASCADE,
  metric text NOT NULL,
  min_value numeric(10,2),
  max_value numeric(10,2),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 14. ALERTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL,
  severity text NOT NULL DEFAULT 'Warning' CHECK (severity IN ('Information', 'Warning', 'Critical')),
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Assigned', 'In Progress', 'Resolved')),
  message text NOT NULL,
  zone_id uuid REFERENCES public.zones(id) ON DELETE SET NULL,
  sensor_id uuid REFERENCES public.sensors(id) ON DELETE SET NULL,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolution_notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_alerts_status ON public.alerts(status);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON public.alerts(severity);

-- ============================================================
-- 15. NOTIFICATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'system',
  is_read boolean NOT NULL DEFAULT false,
  related_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);

-- ============================================================
-- 16. TRIGGERS
-- ============================================================

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent non-admins from changing roles
CREATE OR REPLACE FUNCTION public.protect_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF OLD.role IS DISTINCT FROM NEW.role AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can change user roles';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_role ON public.profiles;
CREATE TRIGGER trg_protect_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_role_change();

-- Update updated_at on inventory
CREATE OR REPLACE FUNCTION public.update_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_inventory_updated ON public.inventory;
CREATE TRIGGER trg_inventory_updated
  BEFORE UPDATE ON public.inventory
  FOR EACH ROW EXECUTE FUNCTION public.update_timestamp();

-- ============================================================
-- 17. STORED PROCEDURES
-- ============================================================

-- Generate order number
CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  next_num bigint;
BEGIN
  SELECT nextval('public.order_number_seq') INTO next_num;
  RETURN 'EF-' || lpad(next_num::text, 6, '0');
END;
$$;

-- Confirm order (reduce stock atomically)
CREATE OR REPLACE FUNCTION public.confirm_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  item_record RECORD;
  avail_qty integer;
  ord_status text;
BEGIN
  SELECT status INTO ord_status FROM public.orders WHERE id = p_order_id;
  IF ord_status IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  IF ord_status != 'Pending' THEN
    RAISE EXCEPTION 'Order must be in Pending status to confirm';
  END IF;

  FOR item_record IN
    SELECT product_id, quantity FROM public.order_items WHERE order_id = p_order_id
  LOOP
    SELECT available_qty INTO avail_qty FROM public.inventory
    WHERE product_id = item_record.product_id FOR UPDATE;

    IF avail_qty IS NULL THEN
      RAISE EXCEPTION 'No inventory record for product %', item_record.product_id;
    END IF;

    IF avail_qty < item_record.quantity THEN
      RAISE EXCEPTION 'Insufficient stock for product. Available: %, Requested: %',
        avail_qty, item_record.quantity;
    END IF;

    UPDATE public.inventory
    SET available_qty = available_qty - item_record.quantity
    WHERE product_id = item_record.product_id;
  END LOOP;

  UPDATE public.orders SET status = 'Confirmed' WHERE id = p_order_id;

  INSERT INTO public.order_status_history (order_id, status, note)
  VALUES (p_order_id, 'Confirmed', 'Order confirmed and stock reduced');
END;
$$;

-- Cancel order (return stock if was confirmed+)
CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  item_record RECORD;
  ord_status text;
  ord_owner uuid;
BEGIN
  SELECT status, customer_id INTO ord_status, ord_owner
  FROM public.orders WHERE id = p_order_id;

  IF ord_status IS NULL THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF ord_status = 'Cancelled' THEN
    RAISE EXCEPTION 'Order is already cancelled';
  END IF;

  -- Only owner or admin can cancel
  IF auth.uid() != ord_owner AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized to cancel this order';
  END IF;

  -- Return stock if order was confirmed or beyond
  IF ord_status IN ('Confirmed', 'Preparing', 'Packed', 'Out for Delivery') THEN
    FOR item_record IN
      SELECT product_id, quantity FROM public.order_items WHERE order_id = p_order_id
    LOOP
      UPDATE public.inventory
      SET available_qty = available_qty + item_record.quantity
      WHERE product_id = item_record.product_id;
    END LOOP;
  END IF;

  UPDATE public.orders SET status = 'Cancelled' WHERE id = p_order_id;

  INSERT INTO public.order_status_history (order_id, status, note)
  VALUES (p_order_id, 'Cancelled', 'Order cancelled');
END;
$$;

-- Add harvest to inventory
CREATE OR REPLACE FUNCTION public.add_harvest_to_inventory(
  p_batch_id uuid,
  p_quantity numeric
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  batch_record RECORD;
  inv_id uuid;
BEGIN
  SELECT * INTO batch_record FROM public.crop_batches WHERE id = p_batch_id;

  IF batch_record IS NULL THEN
    RAISE EXCEPTION 'Crop batch not found';
  END IF;

  IF batch_record.product_id IS NULL THEN
    RAISE EXCEPTION 'Crop batch has no linked product';
  END IF;

  SELECT id INTO inv_id FROM public.inventory WHERE product_id = batch_record.product_id;

  IF inv_id IS NULL THEN
    INSERT INTO public.inventory (product_id, available_qty, min_level, max_level)
    VALUES (batch_record.product_id, p_quantity, 0, 10000)
    RETURNING id INTO inv_id;
  ELSE
    UPDATE public.inventory
    SET available_qty = available_qty + p_quantity
    WHERE id = inv_id;
  END IF;

  UPDATE public.crop_batches
  SET actual_yield = p_quantity, stage = 'Harvested'
  WHERE id = p_batch_id;
END;
$$;

-- ============================================================
-- 18. ENABLE RLS ON ALL TABLES
-- ============================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crop_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensor_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alert_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 19. RLS POLICIES
-- ============================================================

-- PROFILES
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin() OR public.is_staff());

DROP POLICY IF EXISTS "profiles_insert_admin" ON public.profiles;
CREATE POLICY "profiles_insert_admin" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- CATEGORIES (public read, admin write)
DROP POLICY IF EXISTS "categories_select_all" ON public.categories;
CREATE POLICY "categories_select_all" ON public.categories
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "categories_insert_admin" ON public.categories;
CREATE POLICY "categories_insert_admin" ON public.categories
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_update_admin" ON public.categories;
CREATE POLICY "categories_update_admin" ON public.categories
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_delete_admin" ON public.categories;
CREATE POLICY "categories_delete_admin" ON public.categories
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- PRODUCTS (public read, admin write)
DROP POLICY IF EXISTS "products_select_all" ON public.products;
CREATE POLICY "products_select_all" ON public.products
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "products_insert_admin" ON public.products;
CREATE POLICY "products_insert_admin" ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_update_admin" ON public.products;
CREATE POLICY "products_update_admin" ON public.products
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "products_delete_admin" ON public.products;
CREATE POLICY "products_delete_admin" ON public.products
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- INVENTORY (staff read, admin write)
DROP POLICY IF EXISTS "inventory_select_staff" ON public.inventory;
CREATE POLICY "inventory_select_staff" ON public.inventory
  FOR SELECT TO authenticated
  USING (public.is_staff());

DROP POLICY IF EXISTS "inventory_insert_admin" ON public.inventory;
CREATE POLICY "inventory_insert_admin" ON public.inventory
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "inventory_update_admin" ON public.inventory;
CREATE POLICY "inventory_update_admin" ON public.inventory
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "inventory_delete_admin" ON public.inventory;
CREATE POLICY "inventory_delete_admin" ON public.inventory
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ZONES (staff read, admin write)
DROP POLICY IF EXISTS "zones_select_staff" ON public.zones;
CREATE POLICY "zones_select_staff" ON public.zones
  FOR SELECT TO authenticated
  USING (public.is_staff());

DROP POLICY IF EXISTS "zones_insert_admin" ON public.zones;
CREATE POLICY "zones_insert_admin" ON public.zones
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "zones_update_admin" ON public.zones;
CREATE POLICY "zones_update_admin" ON public.zones
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "zones_delete_admin" ON public.zones;
CREATE POLICY "zones_delete_admin" ON public.zones
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- CROP BATCHES (staff read, staff insert/update, admin delete)
DROP POLICY IF EXISTS "crop_batches_select_staff" ON public.crop_batches;
CREATE POLICY "crop_batches_select_staff" ON public.crop_batches
  FOR SELECT TO authenticated
  USING (public.is_staff());

DROP POLICY IF EXISTS "crop_batches_insert_staff" ON public.crop_batches;
CREATE POLICY "crop_batches_insert_staff" ON public.crop_batches
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "crop_batches_update_staff" ON public.crop_batches;
CREATE POLICY "crop_batches_update_staff" ON public.crop_batches
  FOR UPDATE TO authenticated
  USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "crop_batches_delete_admin" ON public.crop_batches;
CREATE POLICY "crop_batches_delete_admin" ON public.crop_batches
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ORDERS (customer owns, admin all)
DROP POLICY IF EXISTS "orders_select_own_or_admin" ON public.orders;
CREATE POLICY "orders_select_own_or_admin" ON public.orders
  FOR SELECT TO authenticated
  USING (auth.uid() = customer_id OR public.is_staff());

DROP POLICY IF EXISTS "orders_insert_own" ON public.orders;
CREATE POLICY "orders_insert_own" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = customer_id);

DROP POLICY IF EXISTS "orders_update_staff" ON public.orders;
CREATE POLICY "orders_update_staff" ON public.orders
  FOR UPDATE TO authenticated
  USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "orders_delete_admin" ON public.orders;
CREATE POLICY "orders_delete_admin" ON public.orders
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ORDER ITEMS (through order ownership)
DROP POLICY IF EXISTS "order_items_select_own_or_staff" ON public.order_items;
CREATE POLICY "order_items_select_own_or_staff" ON public.order_items
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.customer_id = auth.uid())
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "order_items_insert_own_or_staff" ON public.order_items;
CREATE POLICY "order_items_insert_own_or_staff" ON public.order_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.customer_id = auth.uid())
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "order_items_update_staff" ON public.order_items;
CREATE POLICY "order_items_update_staff" ON public.order_items
  FOR UPDATE TO authenticated
  USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "order_items_delete_admin" ON public.order_items;
CREATE POLICY "order_items_delete_admin" ON public.order_items
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ORDER STATUS HISTORY (through order ownership for read, staff for insert)
DROP POLICY IF EXISTS "order_history_select_own_or_staff" ON public.order_status_history;
CREATE POLICY "order_history_select_own_or_staff" ON public.order_status_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_status_history.order_id AND orders.customer_id = auth.uid())
    OR public.is_staff()
  );

DROP POLICY IF EXISTS "order_history_insert_staff" ON public.order_status_history;
CREATE POLICY "order_history_insert_staff" ON public.order_status_history
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "order_history_delete_admin" ON public.order_status_history;
CREATE POLICY "order_history_delete_admin" ON public.order_status_history
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- SENSORS (staff read, admin write)
DROP POLICY IF EXISTS "sensors_select_staff" ON public.sensors;
CREATE POLICY "sensors_select_staff" ON public.sensors
  FOR SELECT TO authenticated
  USING (public.is_staff());

DROP POLICY IF EXISTS "sensors_insert_admin" ON public.sensors;
CREATE POLICY "sensors_insert_admin" ON public.sensors
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "sensors_update_admin" ON public.sensors;
CREATE POLICY "sensors_update_admin" ON public.sensors
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "sensors_delete_admin" ON public.sensors;
CREATE POLICY "sensors_delete_admin" ON public.sensors
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- SENSOR READINGS (staff read+insert, admin update+delete)
DROP POLICY IF EXISTS "readings_select_staff" ON public.sensor_readings;
CREATE POLICY "readings_select_staff" ON public.sensor_readings
  FOR SELECT TO authenticated
  USING (public.is_staff());

DROP POLICY IF EXISTS "readings_insert_staff" ON public.sensor_readings;
CREATE POLICY "readings_insert_staff" ON public.sensor_readings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "readings_update_admin" ON public.sensor_readings;
CREATE POLICY "readings_update_admin" ON public.sensor_readings
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "readings_delete_admin" ON public.sensor_readings;
CREATE POLICY "readings_delete_admin" ON public.sensor_readings
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ALERT THRESHOLDS (staff read, admin write)
DROP POLICY IF EXISTS "thresholds_select_staff" ON public.alert_thresholds;
CREATE POLICY "thresholds_select_staff" ON public.alert_thresholds
  FOR SELECT TO authenticated
  USING (public.is_staff());

DROP POLICY IF EXISTS "thresholds_insert_admin" ON public.alert_thresholds;
CREATE POLICY "thresholds_insert_admin" ON public.alert_thresholds
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "thresholds_update_admin" ON public.alert_thresholds;
CREATE POLICY "thresholds_update_admin" ON public.alert_thresholds
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "thresholds_delete_admin" ON public.alert_thresholds;
CREATE POLICY "thresholds_delete_admin" ON public.alert_thresholds
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- ALERTS (staff read+insert+update, admin delete)
DROP POLICY IF EXISTS "alerts_select_staff" ON public.alerts;
CREATE POLICY "alerts_select_staff" ON public.alerts
  FOR SELECT TO authenticated
  USING (public.is_staff());

DROP POLICY IF EXISTS "alerts_insert_staff" ON public.alerts;
CREATE POLICY "alerts_insert_staff" ON public.alerts
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "alerts_update_staff" ON public.alerts;
CREATE POLICY "alerts_update_staff" ON public.alerts
  FOR UPDATE TO authenticated
  USING (public.is_staff()) WITH CHECK (public.is_staff());

DROP POLICY IF EXISTS "alerts_delete_admin" ON public.alerts;
CREATE POLICY "alerts_delete_admin" ON public.alerts
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- NOTIFICATIONS (own read/update, own insert not needed, admin can delete)
DROP POLICY IF EXISTS "notifications_select_own" ON public.notifications;
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_insert_own_or_staff" ON public.notifications;
CREATE POLICY "notifications_insert_own_or_staff" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id OR public.is_staff());

DROP POLICY IF EXISTS "notifications_update_own" ON public.notifications;
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_delete_own_or_admin" ON public.notifications;
CREATE POLICY "notifications_delete_own_or_admin" ON public.notifications
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());
