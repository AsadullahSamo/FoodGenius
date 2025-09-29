-- Migration: drop health_goals column from users table
-- Timestamp: 1759176584946
-- Reason: health_goals field is redundant as health_conditions already serves this purpose

BEGIN;

ALTER TABLE users DROP COLUMN IF EXISTS health_goals;

COMMIT;
