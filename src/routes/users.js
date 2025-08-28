const express = require('express');
const router = express.Router();
const multer = require('multer');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { executeQuery, getUserById, getUserByEmail, createUser } = require('../config/database');
const { uploadFile, deleteFile } = require('../config/cloudStorage');
const { validate, veterinarianSchema } = require('../middleware/validation');
const bcrypt = require('bcryptjs');

// Multer configuration for memory storage
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        // Check if file is an image
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    }
});

// Helper function to generate file name from user name
const generateFileName = (userName, fileExtension) => {
    // Remove spaces, special characters, and convert to lowercase
    const cleanName = userName
        .replace(/[^a-zA-Z0-9]/g, '')
        .toLowerCase();
    const timestamp = Date.now();
    return `${cleanName}_${timestamp}${fileExtension}`;
};

// Upload profile picture
router.post('/profile-picture', authenticateToken, upload.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No image file uploaded'
            });
        }

        const userId = req.user.id;
        
        // Get current user data
        const userResult = await getUserById(userId);
        if (!userResult.success || userResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = userResult.data[0];
        
        // Generate new filename based on user name
        const fileExtension = req.file.originalname.substring(req.file.originalname.lastIndexOf('.'));
        const fileName = generateFileName(user.name, fileExtension);
        
        // Delete old avatar if exists
        if (user.avatar_url) {
            try {
                // Extract filename from URL
                const oldFileName = user.avatar_url.split('/').pop();
                if (oldFileName.includes('profiles/')) {
                    await deleteFile(`profiles/${oldFileName.split('profiles/')[1]}`);
                }
            } catch (deleteError) {
                console.warn('Could not delete old avatar:', deleteError);
            }
        }

        // Upload new image to Google Cloud Storage
        const uploadResult = await uploadFile(
            fileName,
            req.file.buffer,
            req.file.mimetype,
            'profiles'
        );

        if (!uploadResult.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to upload image to cloud storage'
            });
        }

        // Update user avatar_url in database
        const updateQuery = 'UPDATE users SET avatar_url = ? WHERE id = ?';
        const updateResult = await executeQuery(updateQuery, [uploadResult.publicUrl, userId]);

        if (!updateResult.success) {
            // If database update fails, delete uploaded file
            await deleteFile(`profiles/${fileName}`);
            return res.status(500).json({
                success: false,
                message: 'Failed to update user profile'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Profile picture updated successfully',
            data: {
                avatar_url: uploadResult.publicUrl
            }
        });

    } catch (error) {
        console.error('Upload profile picture error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Delete profile picture
router.delete('/profile-picture', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Get current user data
        const userResult = await getUserById(userId);
        if (!userResult.success || userResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = userResult.data[0];
        
        if (!user.avatar_url) {
            return res.status(400).json({
                success: false,
                message: 'No profile picture to delete'
            });
        }

        // Delete file from cloud storage
        try {
            const fileName = user.avatar_url.split('/').pop();
            if (fileName.includes('profiles/')) {
                await deleteFile(`profiles/${fileName.split('profiles/')[1]}`);
            }
        } catch (deleteError) {
            console.warn('Could not delete avatar file:', deleteError);
        }

        // Update user avatar_url to null in database
        const updateQuery = 'UPDATE users SET avatar_url = NULL WHERE id = ?';
        const updateResult = await executeQuery(updateQuery, [userId]);

        if (!updateResult.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to update user profile'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Profile picture deleted successfully'
        });

    } catch (error) {
        console.error('Delete profile picture error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get all users (admin only)
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const query = `
            SELECT 
                u.id,
                u.name,
                u.email,
                r.name as role_name,
                u.specialization,
                u.rating,
                u.is_available,
                u.avatar_url,
                u.created_at
            FROM users u
            JOIN roles r ON u.role_id = r.id
            ORDER BY u.created_at DESC
        `;
        
        const result = await executeQuery(query);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch users'
            });
        }

        res.status(200).json({
            success: true,
            data: { users: result.data }
        });

    } catch (error) {
        console.error('Get all users error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get all veterinarians (for consultation selection)
router.get('/veterinarians', authenticateToken, async (req, res) => {
    try {
        const query = `
            SELECT 
                u.id, 
                u.name, 
                u.email,
                u.specialization, 
                u.rating, 
                u.is_available,
                u.avatar_url,
                u.created_at
            FROM users u
            WHERE u.role_id = 2 AND u.is_available = 1
            ORDER BY u.rating DESC, u.name ASC
        `;
        
        const result = await executeQuery(query);
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to fetch veterinarians'
            });
        }

        if (result.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No veterinarians found'
            });
        }

        res.status(200).json({
            success: true,
            data: { veterinarians: result.data }
        });

    } catch (error) {
        console.error('Get veterinarians error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get user by ID (admin only or own profile)
router.get('/:id', authenticateToken, async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        
        // Check authorization - admin can see all, user can only see own profile
        if (req.user.role !== 'administrator' && req.user.id !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const userResult = await getUserById(userId);
        if (!userResult.success || userResult.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const user = userResult.data[0];
        res.status(200).json({
            success: true,
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role_name,
                    specialization: user.specialization,
                    rating: user.rating,
                    is_available: user.is_available,
                    avatar_url: user.avatar_url,
                    created_at: user.created_at
                }
            }
        });

    } catch (error) {
        console.error('Get user by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get veterinarian by ID (for consultation selection)
router.get('/veterinarian/:id', authenticateToken, async (req, res) => {
    try {
        const veterinarianId = parseInt(req.params.id);
        
        const query = `
            SELECT 
                u.id,
                u.name,
                u.specialization,
                u.rating,
                u.is_available,
                u.avatar_url,
                u.created_at
            FROM users u
            JOIN roles r ON u.role_id = r.id
            WHERE u.id = ? AND r.name = 'veterinarian'
        `;
        
        const result = await executeQuery(query, [veterinarianId]);
        if (!result.success || result.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Veterinarian not found'
            });
        }

        res.status(200).json({
            success: true,
            data: { veterinarian: result.data[0] }
        });

    } catch (error) {
        console.error('Get veterinarian by ID error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Create veterinarian (admin only)
router.post('/veterinarian', authenticateToken, requireAdmin, validate(veterinarianSchema), async (req, res) => {
    try {
        const { name, email, password, specialization, rating, is_available } = req.body;

        // Check if user already exists
        const existingUser = await getUserByEmail(email);
        if (existingUser.success && existingUser.data.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // Hash password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Create user data with veterinarian role (id: 2)
        const userData = {
            name,
            email,
            password_hash: passwordHash,
            role_id: 2 // veterinarian role
        };

        // Create user
        const createResult = await createUser(userData);
        if (!createResult.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to create veterinarian account'
            });
        }

        const userId = createResult.data.insertId;

        // Update veterinarian specialization, rating, and availability
        const updateFields = [];
        const updateValues = [];
        
        if (specialization) {
            updateFields.push('specialization = ?');
            updateValues.push(specialization);
        }
        
        if (rating !== undefined) {
            updateFields.push('rating = ?');
            updateValues.push(rating);
        }
        
        if (is_available !== undefined) {
            updateFields.push('is_available = ?');
            updateValues.push(is_available);
        }
        
        if (updateFields.length > 0) {
            updateValues.push(userId);
            const updateQuery = `UPDATE users SET ${updateFields.join(', ')} WHERE id = ?`;
            await executeQuery(updateQuery, updateValues);
        }

        // Get created user data
        const newUser = await getUserById(userId);
        const user = newUser.data[0];

        res.status(201).json({
            success: true,
            message: 'Veterinarian created successfully',
            data: {
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role_name,
                    specialization: user.specialization,
                    rating: user.rating,
                    is_available: user.is_available,
                    avatar_url: user.avatar_url,
                    created_at: user.created_at
                }
            }
        });

    } catch (error) {
        console.error('Create veterinarian error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Delete user (admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        
        // Check if user exists
        const userCheck = await getUserById(userId);
        if (!userCheck.success || userCheck.data.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Delete user
        const deleteQuery = 'DELETE FROM users WHERE id = ?';
        const result = await executeQuery(deleteQuery, [userId]);
        
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to delete user'
            });
        }

        res.status(200).json({
            success: true,
            message: 'User deleted successfully'
        });

    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;