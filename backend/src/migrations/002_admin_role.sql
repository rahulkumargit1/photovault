-- Migration 002: Add admin role to users
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) DEFAULT 'user';

-- Make the first user (demo user) an admin
UPDATE users SET role = 'admin' WHERE id = 1;

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
