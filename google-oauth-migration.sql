-- Google OAuth Migration
-- Tambahkan field yang diperlukan untuk Google OAuth authentication

-- Tambahkan google_id untuk menyimpan Google user ID
ALTER TABLE users ADD COLUMN google_id VARCHAR(255) UNIQUE NULL COMMENT 'Google OAuth user ID';

-- Tambahkan auth_provider untuk menandai jenis authentication
ALTER TABLE users ADD COLUMN auth_provider ENUM('local', 'google') DEFAULT 'local' COMMENT 'Authentication provider type';

-- Tambahkan avatar_url jika belum ada
ALTER TABLE users ADD COLUMN avatar_url TEXT NULL COMMENT 'Profile picture URL';

-- Buat password_hash opsional (untuk Google OAuth users)
ALTER TABLE users MODIFY COLUMN password_hash TEXT NULL;

-- Index untuk performa
CREATE INDEX idx_users_google_id ON users(google_id);
CREATE INDEX idx_users_auth_provider ON users(auth_provider);

-- Verify changes
DESCRIBE users;