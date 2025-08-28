-- Migration script untuk menyesuaikan database dengan API yang sudah dibuat
-- Execute these queries if needed based on current database state

-- Pastikan roles table ada default values
INSERT IGNORE INTO roles (name) VALUES ('farmer'), ('veterinarian'), ('administrator');

-- Tambahkan updated_at column ke consultations jika belum ada
-- ALTER TABLE consultations ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Tambahkan updated_at column ke prescriptions jika belum ada  
-- ALTER TABLE prescriptions ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Tambahkan updated_at column ke articles jika belum ada
-- ALTER TABLE articles ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Jika perlu menambah constraint pada prescriptions status
-- ALTER TABLE prescriptions MODIFY COLUMN status VARCHAR(20) DEFAULT 'waiting' CHECK (status IN ('waiting', 'approved'));

-- Jika perlu menambah constraint pada consultations status  
-- ALTER TABLE consultations MODIFY COLUMN status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'closed'));

-- Indexes untuk performance (jika belum ada)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_user ON diagnoses(user_id);
CREATE INDEX IF NOT EXISTS idx_consultations_farmer ON consultations(farmer_id);
CREATE INDEX IF NOT EXISTS idx_consultations_vet ON consultations(veterinarian_id);
CREATE INDEX IF NOT EXISTS idx_consultation_messages_consultation ON consultation_messages(consultation_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_farmer ON prescriptions(farmer_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor ON prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON prescriptions(status);