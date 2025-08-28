-- Rating System Migration for ChickFit Backend
-- Adds consultation rating functionality

-- Create consultation_ratings table
CREATE TABLE IF NOT EXISTS consultation_ratings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    consultation_id INT NOT NULL,
    farmer_id INT NOT NULL, 
    veterinarian_id INT NOT NULL,
    rating FLOAT(2,1) NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign keys
    FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE CASCADE,
    FOREIGN KEY (farmer_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (veterinarian_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Prevent duplicate ratings per consultation
    UNIQUE KEY unique_consultation_rating (consultation_id, farmer_id),
    
    -- Indexes for performance
    INDEX idx_veterinarian_rating (veterinarian_id),
    INDEX idx_farmer_rating (farmer_id),
    INDEX idx_consultation_rating (consultation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Create trigger to automatically update average rating in users table
DELIMITER //

CREATE TRIGGER update_vet_rating_after_insert
AFTER INSERT ON consultation_ratings
FOR EACH ROW
BEGIN
    UPDATE users SET rating = (
        SELECT ROUND(AVG(rating), 1) 
        FROM consultation_ratings 
        WHERE veterinarian_id = NEW.veterinarian_id
    ) WHERE id = NEW.veterinarian_id;
END//

CREATE TRIGGER update_vet_rating_after_update
AFTER UPDATE ON consultation_ratings
FOR EACH ROW
BEGIN
    UPDATE users SET rating = (
        SELECT ROUND(AVG(rating), 1) 
        FROM consultation_ratings 
        WHERE veterinarian_id = NEW.veterinarian_id
    ) WHERE id = NEW.veterinarian_id;
END//

CREATE TRIGGER update_vet_rating_after_delete
AFTER DELETE ON consultation_ratings
FOR EACH ROW
BEGIN
    UPDATE users SET rating = (
        SELECT COALESCE(ROUND(AVG(rating), 1), 0)
        FROM consultation_ratings 
        WHERE veterinarian_id = OLD.veterinarian_id
    ) WHERE id = OLD.veterinarian_id;
END//

DELIMITER ;

-- Verify table creation
DESCRIBE consultation_ratings;

-- Show sample data structure
SELECT 'Rating system migration completed successfully!' as status;