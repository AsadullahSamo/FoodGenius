-- Migration: add currency column to users table
-- Timestamp: 1735860060000

BEGIN;

ALTER TABLE users 
  ADD COLUMN IF NOT EXISTS currency TEXT;

COMMIT;