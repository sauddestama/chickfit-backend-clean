const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { executeQuery } = require('./database');

// Serialize user for session
passport.serializeUser((user, done) => {
    done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
    try {
        const query = `
            SELECT u.*, r.name as role_name 
            FROM users u 
            JOIN roles r ON u.role_id = r.id 
            WHERE u.id = ?
        `;
        const result = await executeQuery(query, [id]);
        
        if (result.success && result.data.length > 0) {
            done(null, result.data[0]);
        } else {
            done(null, false);
        }
    } catch (error) {
        done(error, null);
    }
});

// Google OAuth Strategy
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL
}, async (accessToken, refreshToken, profile, done) => {
    try {
        // Check if user already exists with this Google ID
        let query = 'SELECT * FROM users WHERE google_id = ?';
        let result = await executeQuery(query, [profile.id]);
        
        if (result.success && result.data.length > 0) {
            // User exists, return user
            const existingUser = result.data[0];
            return done(null, existingUser);
        }
        
        // Check if user exists with same email
        query = 'SELECT * FROM users WHERE email = ?';
        result = await executeQuery(query, [profile.emails[0].value]);
        
        if (result.success && result.data.length > 0) {
            // User exists with same email, link Google account
            const existingUser = result.data[0];
            const updateQuery = `
                UPDATE users 
                SET google_id = ?, auth_provider = 'google', avatar_url = ?
                WHERE id = ?
            `;
            await executeQuery(updateQuery, [
                profile.id, 
                profile.photos[0].value,
                existingUser.id
            ]);
            
            // Return updated user
            const updatedResult = await executeQuery('SELECT * FROM users WHERE id = ?', [existingUser.id]);
            return done(null, updatedResult.data[0]);
        }
        
        // Create new user
        const createQuery = `
            INSERT INTO users (name, email, google_id, auth_provider, avatar_url, role_id, created_at)
            VALUES (?, ?, ?, 'google', ?, 1, NOW())
        `;
        
        const createResult = await executeQuery(createQuery, [
            profile.displayName,
            profile.emails[0].value,
            profile.id,
            profile.photos[0].value
        ]);
        
        if (createResult.success) {
            // Get the newly created user
            const newUserResult = await executeQuery('SELECT * FROM users WHERE id = ?', [createResult.data.insertId]);
            return done(null, newUserResult.data[0]);
        } else {
            return done(new Error('Failed to create user'), null);
        }
        
    } catch (error) {
        console.error('Google OAuth Strategy Error:', error);
        return done(error, null);
    }
}));

module.exports = passport;