-- =========================================================================
-- MIGRATION: Add missing order_status ENUM values for delivery flow
-- Run this in your Supabase SQL Editor (Dashboard > SQL Editor > New query)
-- =========================================================================

-- Add all missing statuses needed by the delivery/vendor workflow:
-- 'ready_for_pickup'  → vendor marks order as ready
-- 'assigned_to_rider' → vendor assigns a rider
-- 'picked_up'         → rider accepts and picks up order
-- 'out_for_delivery'  → rider is on the way
-- 'rejected'          → vendor or rider rejected
-- 'undelivered'       → failed delivery attempt

-- Note: ENUM values can only be ADDED in Postgres, not renamed.
-- Each ADD VALUE is idempotent-safe using IF NOT EXISTS.

ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'ready_for_pickup';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'assigned_to_rider';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'picked_up';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'out_for_delivery';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'rejected';
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'undelivered';

-- Verify: List current enum values
SELECT unnest(enum_range(NULL::order_status)) AS order_status_values;
