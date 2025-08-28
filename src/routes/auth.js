const express = require('express');
const router = express.Router();
const passport = require('passport');
const { generateToken } = require('../config/auth');
const { 
    register, 
    login, 
    getProfile, 
    updateProfile, 
    changePassword 
} = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { 
    validate, 
    registerSchema, 
    loginSchema, 
    profileUpdateSchema 
} = require('../middleware/validation');
const Joi = require('joi');

// Password change validation schema
const changePasswordSchema = Joi.object({
    currentPassword: Joi.string().required().messages({
        'any.required': 'Current password is required'
    }),
    newPassword: Joi.string().min(6).required().messages({
        'string.min': 'New password must be at least 6 characters long',
        'any.required': 'New password is required'
    })
});

// Traditional Routes
router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/profile', authenticateToken, getProfile);
router.put('/profile', authenticateToken, validate(profileUpdateSchema), updateProfile);
router.put('/change-password', authenticateToken, validate(changePasswordSchema), changePassword);

// Google OAuth Routes
// Redirect to Google for authentication
router.get('/google', 
    passport.authenticate('google', { 
        scope: ['profile', 'email'] 
    })
);

// Handle callback from Google
router.get('/google/callback',
    passport.authenticate('google', { 
        failureRedirect: '/auth/failure',
        session: false 
    }),
    async (req, res) => {
        try {
            // Generate JWT token for the authenticated user
            const tokenPayload = {
                userId: req.user.id,
                email: req.user.email,
                role: 'farmer' // Google users are always farmers
            };
            
            const token = generateToken(tokenPayload);
            
            // Check if request is from mobile app (via user-agent or query param)
            const isMobileApp = req.query.mobile === 'true' || 
                               req.get('User-Agent')?.includes('ChickFit') ||
                               req.get('User-Agent')?.includes('Flutter');
            
            if (isMobileApp) {
                // For mobile app: redirect to deep link with token
                const deepLinkUrl = `chickfit://auth/success?token=${token}&user=${encodeURIComponent(JSON.stringify({
                    id: req.user.id,
                    name: req.user.name,
                    email: req.user.email,
                    role: 'farmer',
                    avatar_url: req.user.avatar_url
                }))}`;
                
                // Return HTML that automatically redirects to deep link
                res.send(`
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <title>Login Success</title>
                        <script>
                            // Try to open deep link
                            window.location.href = '${deepLinkUrl}';
                            
                            // Fallback: show success message after 2 seconds
                            setTimeout(function() {
                                document.body.innerHTML = '<h2>Login successful! Please return to the app.</h2><p>Token: ${token.substring(0, 20)}...</p>';
                            }, 2000);
                        </script>
                    </head>
                    <body>
                        <h2>Redirecting to ChickFit app...</h2>
                        <p>If you're not redirected automatically, please return to the app manually.</p>
                    </body>
                    </html>
                `);
            } else {
                // For web/testing: redirect to success page with token as query parameter
                res.redirect(`/api/auth/success?token=${token}&user=${encodeURIComponent(JSON.stringify({
                    id: req.user.id,
                    name: req.user.name,
                    email: req.user.email,
                    role: 'farmer',
                    avatar_url: req.user.avatar_url
                }))}`);
            }
        } catch (error) {
            console.error('Google OAuth callback error:', error);
            res.redirect('/auth/failure');
        }
    }
);

// Success route (for testing/web interface)
router.get('/success', (req, res) => {
    const { token, user } = req.query;
    res.json({
        success: true,
        message: 'Google authentication successful',
        data: {
            token,
            user: JSON.parse(decodeURIComponent(user))
        }
    });
});

// Mobile-friendly API endpoint for Google OAuth
router.get('/google/mobile', 
    passport.authenticate('google', { 
        scope: ['profile', 'email'] 
    })
);

// Mobile API callback - returns JSON instead of redirect
router.get('/google/mobile/callback',
    passport.authenticate('google', { 
        failureRedirect: '/api/auth/mobile/failure',
        session: false 
    }),
    async (req, res) => {
        try {
            // Generate JWT token for the authenticated user
            const tokenPayload = {
                userId: req.user.id,
                email: req.user.email,
                role: 'farmer' // Google users are always farmers
            };
            
            const token = generateToken(tokenPayload);
            
            // Return JSON response for mobile app
            res.status(200).json({
                success: true,
                message: 'Google authentication successful',
                data: {
                    token,
                    user: {
                        id: req.user.id,
                        name: req.user.name,
                        email: req.user.email,
                        role: 'farmer',
                        avatar_url: req.user.avatar_url,
                        auth_provider: 'google',
                        created_at: req.user.created_at
                    }
                }
            });
            
        } catch (error) {
            console.error('Google OAuth mobile callback error:', error);
            res.status(500).json({
                success: false,
                message: 'Authentication failed',
                error: error.message
            });
        }
    }
);

// Mobile failure route
router.get('/mobile/failure', (req, res) => {
    res.status(401).json({
        success: false,
        message: 'Google authentication failed'
    });
});

// Failure route
router.get('/failure', (req, res) => {
    res.status(401).json({
        success: false,
        message: 'Google authentication failed'
    });
});

module.exports = router;