-- Migration: drop cultural_preferences column from users
-- Timestamp: 1709010000000

BEGIN;

ALTER TABLE users DROP COLUMN IF EXISTS cultural_preferences;

COMMIT;
