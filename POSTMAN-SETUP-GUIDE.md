# 🧪 Postman Testing Guide - ChickFit Backend API

## 📋 Quick Setup

### 1. Import Files
1. **Import Environment**: `ChickFit-Environment.postman_environment.json`
2. **Import Collection**: `ChickFit-API-Collection.postman_collection.json`

### 2. Configure Environment
1. Select "ChickFit Backend Environment"
2. Update `baseUrl` if needed:
   - **Production**: `https://chickfit-backend-dot-chickfit-project.appspot.com`
   - **Local**: `http://localhost:8080`

## 🎯 Testing Flow Recommendations

### **Step 1: Health Check**
```
GET /health
```
Verify API is running

### **Step 2: Authentication Flow**
1. **Register Farmer** - Creates farmer account (role auto-assigned)
2. **Login** - Get auth token (auto-saved to environment)
3. **Get Profile** - Verify user data

### **Step 3: Admin Setup** 
1. Login as admin (if you have admin account)
2. **Create Veterinarian** - Creates vet account
3. **Get All Users** - View all users in dashboard

### **Step 4: Prescription Flow Testing**
1. **Get Diagnosis History** - View available diagnoses
2. **Request Prescription** (as farmer) - Status: waiting
3. Login as veterinarian
4. **Get Waiting Prescriptions** - See pending requests
5. **Provide Prescription** - Change status to approved
6. **Get Prescription Detail** - View complete prescription

### **Step 5: Consultation Chat Testing**
1. **Get Available Veterinarians** - Find online vets
2. **Start Consultation** - Begin chat session
3. **Send Message** - Test messaging system
4. **Get Consultation Messages** - View chat history
5. **Close Consultation** - End session

### **Step 6: Articles Management**
1. **Get Published Articles** - Public access
2. Login as admin
3. **Create Article** - Add new content
4. **Update Article** - Edit existing
5. **Get All Articles (Admin)** - View all including unpublished
6. **Delete Article** - Remove content

## 🔐 Authentication Notes

- **Auto Token Management**: Login requests automatically save tokens
- **Bearer Auth**: Collection uses Bearer token authentication
- **Role-based Testing**: Different endpoints require different roles
- **Token Storage**: Tokens saved in environment variables

## 📊 Environment Variables Auto-Set

These variables are automatically populated during testing:
- `authToken` - JWT token (auto-set on login)
- `userId` - Current user ID (auto-set on login/register)
- `farmerId` - Farmer ID (auto-set for farmers)
- `veterinarianId` - Vet ID (auto-set for vets)
- `adminId` - Admin ID (auto-set for admins)
- `consultationId` - Consultation ID (auto-set on creation)
- `prescriptionId` - Prescription ID (auto-set on creation)
- `articleId` - Article ID (auto-set on creation)

## 🎭 Role-Based Testing

### **Farmer Role (ID: 1)**
- Register via `/api/auth/register` (auto-assigned)
- Can: Request prescriptions, start consultations, view articles
- Cannot: Create users, manage articles, approve prescriptions

### **Veterinarian Role (ID: 2)**
- Created by admin via `/api/users/veterinarian`
- Can: Provide prescriptions, verify diagnoses, participate in consultations
- Cannot: Manage users, create articles

### **Administrator Role (ID: 3)**
- Can: Everything - user management, article management, view all data
- Access: All admin endpoints

## 🚀 Quick Test Scenarios

### **Scenario 1: Complete Prescription Flow**
1. Register/Login as farmer
2. View diagnosis history
3. Request prescription for a diagnosis
4. Switch to veterinarian account
5. View waiting prescriptions
6. Provide prescription details
7. Switch back to farmer
8. View updated prescription

### **Scenario 2: Real-time Consultation**
1. Login as farmer
2. Get available veterinarians
3. Start consultation with available vet
4. Send multiple messages
5. Switch to vet account
6. Reply to messages
7. Close consultation
8. Verify chat history

### **Scenario 3: Content Management**
1. Login as admin
2. Create draft article (published: false)
3. Update article content
4. Publish article (published: true)
5. View as public user
6. Delete article

## 🔍 Debugging Tips

1. **Check Response**: Always verify response status and data
2. **Environment Variables**: Ensure auto-populated IDs are correct
3. **Authentication**: Verify Bearer token is set correctly
4. **Role Permissions**: Use appropriate role for each endpoint
5. **Database State**: Some tests require existing data (diagnoses, etc.)

## 📱 Expected Response Formats

### **Success Response**
```json
{
    "success": true,
    "message": "Operation successful",
    "data": { /* response data */ }
}
```

### **Error Response**
```json
{
    "success": false,
    "message": "Error description"
}
```

### **Authentication Response**
```json
{
    "success": true,
    "message": "Login successful",
    "data": {
        "token": "jwt_token_here",
        "user": {
            "id": 1,
            "name": "User Name",
            "email": "user@example.com",
            "role": "farmer"
        }
    }
}
```

## 🎉 Happy Testing!

This collection covers all API endpoints with proper authentication and environment variable management. Follow the testing flows for best results!