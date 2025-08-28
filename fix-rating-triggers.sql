-- Fix Rating System - Create Triggers and Update Existing Ratings
-- Execute this to fix the missing triggers issue

-- Drop existing triggers if any (to avoid conflicts)
DROP TRIGGER IF EXISTS update_vet_rating_after_insert;
DROP TRIGGER IF EXISTS update_vet_rating_after_update;
DROP TRIGGER IF EXISTS update_vet_rating_after_delete;

-- Create triggers to automatically update average rating in users table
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

-- Manual fix: Update existing ratings that weren't calculated
-- Update veterinarian ID 5 (has 1 rating of 4.5)
UPDATE users SET rating = (
    SELECT ROUND(AVG(rating), 1) 
    FROM consultation_ratings 
    WHERE veterinarian_id = 5
) WHERE id = 5;

-- Update veterinarian ID 11 (has 1 rating of 4.5) 
UPDATE users SET rating = (
    SELECT ROUND(AVG(rating), 1) 
    FROM consultation_ratings 
    WHERE veterinarian_id = 11
) WHERE id = 11;

-- Verify triggers were created
SHOW TRIGGERS LIKE '%rating%';

-- Verify ratings were updated
SELECT u.id, u.name, u.rating, COUNT(cr.id) as total_ratings
FROM users u 
LEFT JOIN consultation_ratings cr ON u.id = cr.veterinarian_id 
WHERE u.role_id = 2 
GROUP BY u.id
ORDER BY u.rating DESC;

SELECT 'Rating system triggers fixed and existing data updated!' as status;