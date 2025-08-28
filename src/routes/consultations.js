const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { executeQuery } = require('../config/database');
const { validate, ratingSchema } = require('../middleware/validation');

// Get current user's consultations
router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const query = `
            SELECT 
                c.id,
                c.status,
                c.created_at,
                c.farmer_id,
                c.veterinarian_id,
                f.name as farmer_name,
                f.avatar_url as farmer_avatar,
                v.name as veterinarian_name,
                v.avatar_url as veterinarian_avatar,
                v.specialization,
                (SELECT COUNT(*) FROM consultation_messages WHERE consultation_id = c.id) as message_count,
                (SELECT message FROM consultation_messages WHERE consultation_id = c.id ORDER BY sent_at DESC LIMIT 1) as last_message,
                (SELECT sent_at FROM consultation_messages WHERE consultation_id = c.id ORDER BY sent_at DESC LIMIT 1) as last_message_time
            FROM consultations c
            JOIN users f ON c.farmer_id = f.id
            JOIN users v ON c.veterinarian_id = v.id
            WHERE c.farmer_id = ? OR c.veterinarian_id = ?
            ORDER BY c.created_at DESC
        `;

        const result = await executeQuery(query, [userId, userId]);
        if (!result.success) {
            console.error('Database error:', result.error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch consultations'
            });
        }

        // Format response based on user role
        const formattedConsultations = result.data.map(consultation => {
            const isUserFarmer = consultation.farmer_id === userId;
            
            return {
                id: consultation.id,
                status: consultation.status,
                created_at: consultation.created_at,
                message_count: consultation.message_count,
                last_message: consultation.last_message,
                last_message_time: consultation.last_message_time,
                // Show the OTHER person's info (who they're chatting with)
                chat_with: {
                    id: isUserFarmer ? consultation.veterinarian_id : consultation.farmer_id,
                    name: isUserFarmer ? consultation.veterinarian_name : consultation.farmer_name,
                    avatar_url: isUserFarmer ? consultation.veterinarian_avatar : consultation.farmer_avatar,
                    role: isUserFarmer ? 'veterinarian' : 'farmer',
                    specialization: isUserFarmer ? consultation.specialization : null
                }
            };
        });

        res.status(200).json({
            success: true,
            data: { consultations: formattedConsultations }
        });

    } catch (error) {
        console.error('Get consultations error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get specific consultation by ID
router.get('/:consultationId', authenticateToken, async (req, res) => {
    try {
        const consultationId = parseInt(req.params.consultationId);
        
        // Check if user is part of this consultation
        const consultationCheck = `
            SELECT 
                c.id,
                c.status,
                c.created_at,
                c.farmer_id,
                c.veterinarian_id,
                f.name as farmer_name,
                f.avatar_url as farmer_avatar,
                v.name as veterinarian_name,
                v.avatar_url as veterinarian_avatar,
                v.specialization
            FROM consultations c
            JOIN users f ON c.farmer_id = f.id
            JOIN users v ON c.veterinarian_id = v.id
            WHERE c.id = ?
        `;
        
        const consultationResult = await executeQuery(consultationCheck, [consultationId]);
        if (!consultationResult.success) {
            console.error('Database error:', consultationResult.error);
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch consultation'
            });
        }
        
        if (consultationResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Consultation not found'
            });
        }

        const consultation = consultationResult.data[0];
        if (req.user.id !== consultation.farmer_id && 
            req.user.id !== consultation.veterinarian_id && 
            req.user.role !== 'administrator') {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        res.status(200).json({
            success: true,
            data: { consultation: consultation }
        });

    } catch (error) {
        console.error('Get consultation error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Create new consultation
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { veterinarian_id } = req.body;
        const farmer_id = req.user.id;

        // Check if farmer role
        if (req.user.role !== 'farmer') {
            return res.status(403).json({
                success: false,
                message: 'Only farmers can create consultations'
            });
        }

        // Check if veterinarian exists and is available
        const vetCheck = `
            SELECT id, name, is_available FROM users 
            WHERE id = ? AND role_id = (SELECT id FROM roles WHERE name = 'veterinarian')
        `;
        
        const vetResult = await executeQuery(vetCheck, [veterinarian_id]);
        if (!vetResult.success || vetResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Veterinarian not found'
            });
        }

        if (!vetResult.data[0].is_available) {
            return res.status(400).json({
                success: false,
                message: 'Veterinarian is not available for consultation'
            });
        }

        const query = `
            INSERT INTO consultations (farmer_id, veterinarian_id, status, created_at)
            VALUES (?, ?, 'open', NOW())
        `;

        const result = await executeQuery(query, [farmer_id, veterinarian_id]);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to create consultation'
            });
        }

        res.status(201).json({
            success: true,
            message: 'Consultation started successfully',
            data: { consultation_id: result.data.insertId }
        });

    } catch (error) {
        console.error('Create consultation error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get consultation messages
router.get('/:consultationId/messages', authenticateToken, async (req, res) => {
    try {
        const consultationId = parseInt(req.params.consultationId);
        
        // Check if user is part of this consultation
        const consultationCheck = `
            SELECT farmer_id, veterinarian_id FROM consultations 
            WHERE id = ?
        `;
        
        const consultationResult = await executeQuery(consultationCheck, [consultationId]);
        if (!consultationResult.success || consultationResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Consultation not found'
            });
        }

        const consultation = consultationResult.data[0];
        if (req.user.id !== consultation.farmer_id && 
            req.user.id !== consultation.veterinarian_id && 
            req.user.role !== 'administrator') {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const query = `
            SELECT 
                cm.id,
                cm.message,
                cm.sender_id,
                cm.sent_at,
                u.name as sender_name,
                u.avatar_url as sender_avatar,
                r.name as sender_role
            FROM consultation_messages cm
            JOIN users u ON cm.sender_id = u.id
            JOIN roles r ON u.role_id = r.id
            WHERE cm.consultation_id = ?
            ORDER BY cm.sent_at ASC
        `;

        const result = await executeQuery(query, [consultationId]);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch messages'
            });
        }

        res.status(200).json({
            success: true,
            data: { messages: result.data }
        });

    } catch (error) {
        console.error('Get consultation messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Send message in consultation
router.post('/:consultationId/messages', authenticateToken, async (req, res) => {
    try {
        const consultationId = parseInt(req.params.consultationId);
        const { message } = req.body;
        const sender_id = req.user.id;

        if (!message || message.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Message cannot be empty'
            });
        }

        // Check if user is part of this consultation
        const consultationCheck = `
            SELECT farmer_id, veterinarian_id, status FROM consultations 
            WHERE id = ?
        `;
        
        const consultationResult = await executeQuery(consultationCheck, [consultationId]);
        if (!consultationResult.success || consultationResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Consultation not found'
            });
        }

        const consultation = consultationResult.data[0];
        if (req.user.id !== consultation.farmer_id && req.user.id !== consultation.veterinarian_id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        if (consultation.status === 'closed') {
            return res.status(400).json({
                success: false,
                message: 'Cannot send message to closed consultation'
            });
        }

        // Insert message
        const insertQuery = `
            INSERT INTO consultation_messages (consultation_id, sender_id, message, sent_at)
            VALUES (?, ?, ?, NOW())
        `;

        const result = await executeQuery(insertQuery, [consultationId, sender_id, message.trim()]);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to send message'
            });
        }

        // No need to update updated_at as it doesn't exist in schema
        
        // Get the created message with sender info
        const messageQuery = `
            SELECT 
                cm.id,
                cm.message,
                cm.sender_id,
                cm.sent_at,
                u.name as sender_name,
                u.avatar_url as sender_avatar,
                r.name as sender_role
            FROM consultation_messages cm
            JOIN users u ON cm.sender_id = u.id
            JOIN roles r ON u.role_id = r.id
            WHERE cm.id = ?
        `;

        const messageResult = await executeQuery(messageQuery, [result.data.insertId]);
        
        res.status(201).json({
            success: true,
            message: 'Message sent successfully',
            data: { message: messageResult.data[0] }
        });

    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Close consultation
router.put('/:consultationId/close', authenticateToken, async (req, res) => {
    try {
        const consultationId = parseInt(req.params.consultationId);
        
        // Check if user is part of this consultation
        const consultationCheck = `
            SELECT farmer_id, veterinarian_id, status FROM consultations 
            WHERE id = ?
        `;
        
        const consultationResult = await executeQuery(consultationCheck, [consultationId]);
        if (!consultationResult.success || consultationResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Consultation not found'
            });
        }

        const consultation = consultationResult.data[0];
        if (req.user.id !== consultation.farmer_id && 
            req.user.id !== consultation.veterinarian_id &&
            req.user.role !== 'administrator') {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        if (consultation.status === 'closed') {
            return res.status(400).json({
                success: false,
                message: 'Consultation is already closed'
            });
        }

        // Update consultation status
        const updateQuery = 'UPDATE consultations SET status = "closed" WHERE id = ?';
        const result = await executeQuery(updateQuery, [consultationId]);
        
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to close consultation'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Consultation closed successfully'
        });

    } catch (error) {
        console.error('Close consultation error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Rate consultation (only after it's closed)
router.post('/:consultationId/rate', authenticateToken, validate(ratingSchema), async (req, res) => {
    try {
        const consultationId = parseInt(req.params.consultationId);
        const farmerId = req.user.id;
        const { rating, review } = req.body;

        // Validate input
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: 'Rating must be between 1 and 5'
            });
        }

        // Check if user is farmer in this consultation and consultation is closed
        const consultationCheck = `
            SELECT farmer_id, veterinarian_id, status 
            FROM consultations 
            WHERE id = ?
        `;
        
        const consultationResult = await executeQuery(consultationCheck, [consultationId]);
        
        if (!consultationResult.success || consultationResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Consultation not found'
            });
        }
        
        const consultation = consultationResult.data[0];
        
        // Only farmer can rate the veterinarian
        if (consultation.farmer_id !== farmerId) {
            return res.status(403).json({
                success: false,
                message: 'Only the farmer can rate this consultation'
            });
        }

        // Consultation must be closed before rating
        if (consultation.status !== 'closed') {
            return res.status(400).json({
                success: false,
                message: 'Can only rate closed consultations'
            });
        }

        // Check if already rated
        const existingRatingCheck = `
            SELECT id FROM consultation_ratings 
            WHERE consultation_id = ? AND farmer_id = ?
        `;
        
        const existingResult = await executeQuery(existingRatingCheck, [consultationId, farmerId]);
        
        if (existingResult.success && existingResult.data.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'You have already rated this consultation'
            });
        }

        // Insert rating
        const insertRatingQuery = `
            INSERT INTO consultation_ratings 
            (consultation_id, farmer_id, veterinarian_id, rating, review, created_at)
            VALUES (?, ?, ?, ?, ?, NOW())
        `;
        
        const insertResult = await executeQuery(insertRatingQuery, [
            consultationId, 
            farmerId, 
            consultation.veterinarian_id, 
            rating, 
            review || null
        ]);

        if (!insertResult.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to save rating'
            });
        }

        // Get updated veterinarian rating
        const updatedVetQuery = `
            SELECT rating FROM users WHERE id = ?
        `;
        const updatedVetResult = await executeQuery(updatedVetQuery, [consultation.veterinarian_id]);
        const newAverageRating = updatedVetResult.data[0]?.rating || 0;

        res.status(201).json({
            success: true,
            message: 'Rating submitted successfully',
            data: {
                rating_id: insertResult.data.insertId,
                consultation_id: consultationId,
                rating: rating,
                review: review || null,
                veterinarian_new_average: newAverageRating
            }
        });

    } catch (error) {
        console.error('Rate consultation error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get consultation rating (optional - for viewing rating details)
router.get('/:consultationId/rating', authenticateToken, async (req, res) => {
    try {
        const consultationId = parseInt(req.params.consultationId);
        const userId = req.user.id;

        // Check if user is part of this consultation
        const consultationCheck = `
            SELECT farmer_id, veterinarian_id FROM consultations 
            WHERE id = ?
        `;
        
        const consultationResult = await executeQuery(consultationCheck, [consultationId]);
        
        if (!consultationResult.success || consultationResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Consultation not found'
            });
        }
        
        const consultation = consultationResult.data[0];
        
        if (consultation.farmer_id !== userId && consultation.veterinarian_id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Get rating for this consultation
        const ratingQuery = `
            SELECT 
                cr.id,
                cr.rating,
                cr.review,
                cr.created_at,
                f.name as farmer_name,
                v.name as veterinarian_name
            FROM consultation_ratings cr
            JOIN users f ON cr.farmer_id = f.id
            JOIN users v ON cr.veterinarian_id = v.id
            WHERE cr.consultation_id = ?
        `;
        
        const ratingResult = await executeQuery(ratingQuery, [consultationId]);
        
        if (!ratingResult.success || ratingResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Rating not found for this consultation'
            });
        }

        res.status(200).json({
            success: true,
            data: {
                rating: ratingResult.data[0]
            }
        });

    } catch (error) {
        console.error('Get consultation rating error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;