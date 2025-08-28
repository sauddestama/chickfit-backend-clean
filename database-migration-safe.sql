-- Safe Migration Script for ChickFit Database
-- Execute step by step for safety

-- Step 1: Ensure default roles exist (SAFE - uses INSERT IGNORE)
-- This will NOT duplicate existing roles
INSERT IGNORE INTO roles (name) VALUES ('farmer'), ('veterinarian'), ('administrator');

-- Step 2: Check if these columns exist before running:
-- Run: DESCRIBE consultations; 
-- If 'updated_at' column doesn't exist, uncomment below:
-- ALTER TABLE consultations ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Run: DESCRIBE prescriptions;
-- If 'updated_at' column doesn't exist, uncomment below:
-- ALTER TABLE prescriptions ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Run: DESCRIBE articles;  
-- If 'updated_at' column doesn't exist, uncomment below:
-- ALTER TABLE articles ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- Step 3: Add indexes for better performance (SAFE - uses IF NOT EXISTS)
-- These will NOT interfere with existing data
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_diagnoses_user ON diagnoses(user_id);
CREATE INDEX IF NOT EXISTS idx_consultations_farmer ON consultations(farmer_id);
CREATE INDEX IF NOT EXISTS idx_consultations_vet ON consultations(veterinarian_id);
CREATE INDEX IF NOT EXISTS idx_consultation_messages_consultation ON consultation_messages(consultation_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_farmer ON prescriptions(farmer_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor ON prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON prescriptions(status);

-- Verification queries (run these to check)
SELECT 'Roles check:' as info;
SELECT * FROM roles;

SELECT 'Index check:' as info;
SHOW INDEX FROM users;
SHOW INDEX FROM consultations;
SHOW INDEX FROM prescriptions;