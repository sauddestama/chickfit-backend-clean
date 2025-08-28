# 📋 Postman Testing Files - ChickFit Backend API

## 📁 Files Created

### 1. **ChickFit-Environment.postman_environment.json**
- **Purpose**: Environment variables for API testing
- **Contains**: Base URLs, auth tokens, user IDs, and testing variables
- **Auto-populated**: Tokens and IDs are automatically set during testing

### 2. **ChickFit-API-Collection.postman_collection.json**
- **Purpose**: Complete API collection with all endpoints
- **Features**: 
  - 🏥 Health Check
  - 🔐 Authentication (Register, Login, Profile)
  - 👥 User Management (Enhanced with new endpoints)
  - 💊 Prescriptions (Complete flow: request → waiting → approved)
  - 💬 Consultations (Real-time chat system)
  - 📄 Articles (Full CRUD operations)
  - 🔬 Diagnoses (History and verification)
  - 🖼️ Images (Upload and management)

### 3. **POSTMAN-SETUP-GUIDE.md**
- **Purpose**: Complete setup and testing guide
- **Contains**: Step-by-step instructions, testing flows, role-based testing

### 4. **generate-test-data.js**
- **Purpose**: Script to create sample data for testing
- **Creates**: Sample diagnoses, images, CNN models, articles
- **Usage**: `node generate-test-data.js`

## 🎯 Quick Start

### Import to Postman:
1. Import `ChickFit-Environment.postman_environment.json`
2. Import `ChickFit-API-Collection.postman_collection.json`
3. Select environment: "ChickFit Backend Environment"
4. Start testing with Health Check

### Generate Test Data:
```bash
node generate-test-data.js
```

### Update Environment Variables:
- `baseUrl`: Your deployed App Engine URL
- `diagnosisId`: From generated test data
- `articleId`: From generated test data

## 🔄 Testing Flow

### **Phase 1: Authentication**
1. Health Check
2. Register Farmer
3. Login (token auto-saved)
4. Get Profile

### **Phase 2: User Management** (Admin)
1. Get All Users
2. Create Veterinarian
3. Get User by ID
4. Get Available Veterinarians

### **Phase 3: Prescription Flow**
1. Get Diagnosis History (Farmer)
2. Request Prescription (Farmer)
3. Get Waiting Prescriptions (Vet)
4. Provide Prescription (Vet)
5. Get Prescription Detail

### **Phase 4: Consultation Chat**
1. Start Consultation (Farmer)
2. Send Messages (Both parties)
3. Get Consultation Messages
4. Close Consultation

### **Phase 5: Content Management**
1. Get Published Articles (Public)
2. Create Article (Admin)
3. Update Article (Admin)
4. Delete Article (Admin)

## 🎭 Role-Based Testing

### **Farmer (Role ID: 1)**
✅ Can: Register, request prescriptions, start consultations
❌ Cannot: Create users, manage articles, approve prescriptions

### **Veterinarian (Role ID: 2)**
✅ Can: Provide prescriptions, verify diagnoses, chat consultations
❌ Cannot: Manage users, create articles

### **Administrator (Role ID: 3)**
✅ Can: Everything - full access to all endpoints

## 📊 Environment Variables

Auto-populated during testing:
- `authToken` - JWT authentication token
- `userId` - Current user ID
- `farmerId` - Farmer user ID
- `veterinarianId` - Veterinarian user ID
- `adminId` - Administrator user ID
- `consultationId` - Consultation session ID
- `prescriptionId` - Prescription ID
- `articleId` - Article ID
- `diagnosisId` - Diagnosis ID

## 🚀 Production URLs

Update `baseUrl` in environment:
- **Production**: `https://chickfit-backend-dot-chickfit-project.appspot.com`
- **Local**: `http://localhost:8080`

## 🎉 Features Tested

### ✅ Enhanced User Management
- Complete user CRUD operations
- Role-based access control
- Veterinarian creation by admin only

### ✅ Prescription Flow
- Request → Waiting → Approved status flow
- Farmer requests based on diagnosis
- Veterinarian provides detailed prescriptions

### ✅ Real-time Consultation System
- WhatsApp-like chat interface
- Open → Closed status management
- Message history and real-time communication

### ✅ Complete Articles Management
- Public and admin access levels
- Full CRUD with publish/unpublish
- Content management system

### ✅ Authentication & Authorization
- JWT token management
- Role-based permissions
- Secure endpoints

## 💡 Pro Tips

1. **Auto Token Management**: Login once, test multiple endpoints
2. **Role Switching**: Use different accounts for different roles
3. **Data Dependencies**: Generate test data first for better testing
4. **Error Handling**: Check response status and error messages
5. **Environment Sync**: Keep environment variables updated

---

**Ready for comprehensive API testing! 🧪✨**