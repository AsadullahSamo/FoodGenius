-- Migration: change sustainability_goal column to NUMERIC in users and drop column sustainability_goals
-- Timestamp: 1759172955402

BEGIN;

ALTER TABLE users DROP COLUMN IF EXISTS sustainability_goals;
ALTER TABLE users ADD COLUMN IF NOT EXISTS sustainability_goal NUMERIC;

COMMIT;
