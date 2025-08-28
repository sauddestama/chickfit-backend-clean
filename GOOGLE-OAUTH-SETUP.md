# Google OAuth Setup for ChickFit Backend

## Implementasi Lengkap
✅ **Status: SELESAI** - Dual registration system sudah ready!

## Dua Metode Registrasi Farmer

### 1. **Metode Manual (Form)**
- **Endpoint:** `POST /api/auth/register`
- **Fields:** `name`, `email`, `password`
- **Response:** JWT token + user data
- **Auto-role:** farmer (role_id: 1)

**Example Request:**
```json
{
    "name": "John Farmer",
    "email": "john@example.com", 
    "password": "password123"
}
```

### 2. **Metode Google OAuth**
- **URL:** `GET /api/auth/google` 
- **Flow:** Redirect → Google → Callback → JWT token
- **Auto-role:** farmer (role_id: 1)
- **Auto-fields:** name, email, avatar dari Google

**Usage Flow:**
1. Frontend redirect ke: `https://your-backend.com/api/auth/google`
2. User login di Google
3. Google redirect ke: `/api/auth/google/callback`
4. Backend return JWT token dan user data

## Database Changes

### New Fields di Table `users`:
```sql
-- Jalankan migration ini:
-- Run: mysql -u root -p chickfit_db < google-oauth-migration.sql

ALTER TABLE users ADD COLUMN google_id VARCHAR(255) UNIQUE NULL;
ALTER TABLE users ADD COLUMN auth_provider ENUM('local', 'google') DEFAULT 'local';
ALTER TABLE users ADD COLUMN avatar_url TEXT NULL;
ALTER TABLE users MODIFY COLUMN password_hash TEXT NULL;
```

## Environment Variables

Tambahkan di `.env`:
```env
# Google OAuth Configuration
GOOGLE_CLIENT_ID=your_actual_google_client_id
GOOGLE_CLIENT_SECRET=your_actual_google_client_secret
GOOGLE_CALLBACK_URL=https://your-domain.com/api/auth/google/callback
SESSION_SECRET=your_session_secret
```

## Google Console Setup (LANGKAH PENTING)

### 1. Setup Google Cloud Project
1. Buka [Google Cloud Console](https://console.cloud.google.com/)
2. Pilih project: **chickfit-project** (atau create new)
3. Pastikan billing enabled

### 2. Enable APIs
1. Go to **APIs & Services > Library**
2. Search dan enable:
   - **Google+ API** (deprecated, use People API)
   - **Google People API** 
   - **Google Identity and Access Management (IAM) API**

### 3. Create OAuth 2.0 Credentials
1. Go to **APIs & Services > Credentials**
2. Click **+ CREATE CREDENTIALS > OAuth 2.0 Client IDs**
3. Configure consent screen first (jika belum):
   - User Type: **External**
   - App name: **ChickFit**
   - User support email: your email
   - Scopes: `email`, `profile`
4. Application type: **Web application**
5. Name: **ChickFit Backend OAuth**
6. Authorized redirect URIs:
   - Development: `http://localhost:8080/api/auth/google/callback`
   - Production: `https://your-domain.com/api/auth/google/callback`
   - Cloud Run: `https://chickfit-backend-xxxxx-as.a.run.app/api/auth/google/callback`

### 4. Copy Credentials
- Copy **Client ID** dan **Client Secret**
- Update file `.env` dengan values yang benar

## Testing

### Test Manual Registration:
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"password123"}'
```

### Test Google OAuth:
1. Buka browser: `http://localhost:8080/api/auth/google`
2. Login dengan Google
3. Check response di `/api/auth/success`

## Mobile App Integration

Untuk mobile app, ubah callback di `src/routes/auth.js` untuk return JSON instead of redirect:

```javascript
// Ganti ini di line 66-72:
res.json({
    success: true,
    message: 'Google authentication successful',
    data: {
        token,
        user: {
            id: req.user.id,
            name: req.user.name,
            email: req.user.email,
            role: 'farmer',
            avatar_url: req.user.avatar_url
        }
    }
});
```

## Features

- ✅ Dual registration (manual + Google)
- ✅ Auto farmer role assignment
- ✅ Profile picture dari Google
- ✅ Email uniqueness handling
- ✅ Account linking (same email)
- ✅ JWT token generation
- ✅ Security validation
- ✅ Database migration ready