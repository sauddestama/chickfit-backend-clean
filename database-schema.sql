-- ChickFit Database Schema (Updated to match existing database)
-- Execute in chickfit_db database

-- 1. Roles Table
CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE
);

-- 2. Users Table  
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash TEXT,
    role_id INT,
    specialization TEXT,              -- For veterinarians only
    rating FLOAT DEFAULT 0,           -- For veterinarians only
    is_available BOOLEAN DEFAULT TRUE,-- For veterinarians only
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 3. Images Table
CREATE TABLE IF NOT EXISTS images (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    filename TEXT,
    path TEXT,
    source VARCHAR(20) CHECK (source IN ('upload', 'training')),
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 4. CNN Models Table
CREATE TABLE IF NOT EXISTS cnn_models (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100),
    version VARCHAR(50),
    accuracy FLOAT,
    trained_by INT,
    trained_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    source VARCHAR(20) CHECK (source IN ('manual', 'retraining')),
    FOREIGN KEY (trained_by) REFERENCES users(id)
);

-- 5. Diagnoses Table
CREATE TABLE IF NOT EXISTS diagnoses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    model_id INT,
    image_id INT,
    label VARCHAR(50), -- ND / Coccidiosis / Sehat
    confidence FLOAT,
    verified_by INT,   -- Veterinarian who verified
    verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (model_id) REFERENCES cnn_models(id),
    FOREIGN KEY (image_id) REFERENCES images(id),
    FOREIGN KEY (verified_by) REFERENCES users(id)
);

-- 6. Consultations Table
CREATE TABLE IF NOT EXISTS consultations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    farmer_id INT,
    veterinarian_id INT,
    diagnosis_id INT,
    status VARCHAR(20) DEFAULT 'open', -- open / closed
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (farmer_id) REFERENCES users(id),
    FOREIGN KEY (veterinarian_id) REFERENCES users(id),
    FOREIGN KEY (diagnosis_id) REFERENCES diagnoses(id)
);

-- 7. Consultation Messages Table (Real-time chat)
CREATE TABLE IF NOT EXISTS consultation_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    consultation_id INT,
    sender_id INT,
    message TEXT,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id)
);

-- 8. Prescriptions Table
CREATE TABLE IF NOT EXISTS prescriptions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    diagnosis_id INT,
    doctor_id INT,
    farmer_id INT,
    consultation_id INT,
    medicine TEXT,
    usage_instructions TEXT,
    notes TEXT,
    status VARCHAR(20) DEFAULT 'waiting', -- waiting / approved
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (diagnosis_id) REFERENCES diagnoses(id),
    FOREIGN KEY (doctor_id) REFERENCES users(id),
    FOREIGN KEY (farmer_id) REFERENCES users(id),
    FOREIGN KEY (consultation_id) REFERENCES consultations(id)
);

-- 9. Articles Table
CREATE TABLE IF NOT EXISTS articles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT,
    title TEXT,
    content TEXT,
    thumbnail_url TEXT,
    published BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES users(id)
);

-- 10. Profile Updates Table (Audit log)
CREATE TABLE IF NOT EXISTS profile_updates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    field_name VARCHAR(50),
    old_value TEXT,
    new_value TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 11. Retraining Requests Table
CREATE TABLE IF NOT EXISTS retraining_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT,
    notes TEXT,
    status VARCHAR(20) DEFAULT 'pending', -- pending / completed
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES users(id)
);

-- Indexes for better performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role_id);
CREATE INDEX idx_diagnoses_user ON diagnoses(user_id);
CREATE INDEX idx_consultations_farmer ON consultations(farmer_id);
CREATE INDEX idx_consultations_vet ON consultations(veterinarian_id);
CREATE INDEX idx_consultation_messages_consultation ON consultation_messages(consultation_id);
CREATE INDEX idx_prescriptions_farmer ON prescriptions(farmer_id);
CREATE INDEX idx_prescriptions_doctor ON prescriptions(doctor_id);
CREATE INDEX idx_prescriptions_status ON prescriptions(status);