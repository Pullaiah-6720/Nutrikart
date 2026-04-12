-- ============================================================
-- NUTRIKART — DATABASE MIGRATION (Run in Supabase SQL Editor)
-- ============================================================

-- 1. Add delivery_address column to orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address TEXT;

-- 2. Add missing order_status ENUM values
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'ready_for_pickup';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'assigned_to_rider';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'picked_up';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'out_for_delivery';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'undelivered';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'rejected';

-- Verify:
-- SELECT column_name FROM information_schema.columns WHERE table_name = 'orders';
-- SELECT unnest(enum_range(NULL::order_status));
