-- Add password reset columns to users
ALTER TABLE users
  ADD COLUMN password_reset_token_hash text;

ALTER TABLE users
  ADD COLUMN password_reset_expires_at timestamp;

ALTER TABLE users
  ADD COLUMN password_reset_used boolean DEFAULT false;
