# 📋 Cara Menambahkan Rating Endpoints ke Postman Collection

## **Opsi 1: Import File Baru (Recommended)**

### 1. Import Koleksi Rating
```
1. Buka Postman
2. Click "Import" button
3. Drag & drop file: rating-endpoints.postman_collection.json
4. Click "Import"
```

### 2. Import Environment Variables
```
1. Click gear icon (⚙️) di top-right
2. Click "Import"  
3. Drag & drop file: rating-variables.postman_environment.json
4. Click "Import"
5. Select "ChickFit Rating Variables" environment
```

---

## **Opsi 2: Menambahkan ke Koleksi yang Sudah Ada**

### 1. Tambahkan Folder Baru
```
1. Buka koleksi "ChickFit Backend API - Complete Collection"
2. Right-click pada collection name
3. Select "Add Folder"
4. Name: "🌟 Rating System"
```

### 2. Tambahkan Request "Rate Consultation"
```
1. Right-click folder "🌟 Rating System" 
2. Select "Add Request"
3. Name: "Rate Consultation"

Settings:
- Method: POST
- URL: {{baseUrl}}/api/consultations/{{consultationId}}/rate
- Headers:
  * Content-Type: application/json
  * Authorization: Bearer {{authToken}}
- Body (raw JSON):
{
    "rating": 4.5,
    "review": "Very helpful veterinarian! Quick response and great advice."
}
```

### 3. Tambahkan Request "Get Consultation Rating"
```
1. Right-click folder "🌟 Rating System"
2. Select "Add Request" 
3. Name: "Get Consultation Rating"

Settings:
- Method: GET
- URL: {{baseUrl}}/api/consultations/{{consultationId}}/rating
- Headers:
  * Authorization: Bearer {{authToken}}
```

### 4. Tambahkan Environment Variables
```
1. Click gear icon (⚙️) di top-right
2. Select your existing environment (ex: "ChickFit-Environment")
3. Add variables:
   - consultationId: 1 (initial value)
   - ratingId: (empty - auto-filled after rating)
   - testRating: 4.5
   - testReview: "Test review text"
```

---

## **🧪 Testing Workflow**

### Step 1: Setup Prerequisites
```
1. Set environment variables:
   - baseUrl: https://chickfit-backend-dot-chickfit-project.et.r.appspot.com
   - authToken: [Your farmer JWT token]
   - consultationId: [Valid consultation ID]
```

### Step 2: Test Rating Flow
```
1. First: Close consultation
   PUT {{baseUrl}}/api/consultations/{{consultationId}}/close

2. Then: Rate consultation  
   POST {{baseUrl}}/api/consultations/{{consultationId}}/rate
   Body: {"rating": 4.5, "review": "Great service!"}

3. Finally: Get rating details
   GET {{baseUrl}}/api/consultations/{{consultationId}}/rating
```

### Step 3: Verify Results
```
1. Check response shows new rating
2. Verify veterinarian's average rating updated
3. Test error cases (duplicate rating, not closed, etc.)
```

---

## **📊 Expected Responses**

### ✅ Success Response (Rate):
```json
{
    "success": true,
    "message": "Rating submitted successfully", 
    "data": {
        "rating_id": 1,
        "consultation_id": 1,
        "rating": 4.5,
        "review": "Very helpful veterinarian!",
        "veterinarian_new_average": 4.5
    }
}
```

### ✅ Success Response (Get):
```json
{
    "success": true,
    "data": {
        "rating": {
            "id": 1,
            "rating": 4.5,
            "review": "Very helpful veterinarian!",
            "created_at": "2025-08-09T11:30:00.000Z",
            "farmer_name": "John Farmer", 
            "veterinarian_name": "Dr. Smith"
        }
    }
}
```

### ❌ Common Errors:
```json
// Already rated
{
    "success": false,
    "message": "You have already rated this consultation"
}

// Not closed yet
{
    "success": false,
    "message": "Can only rate closed consultations"
}

// Only farmer can rate
{
    "success": false,
    "message": "Only the farmer can rate this consultation"
}
```

---

## **🎯 Quick Test Checklist**

- [ ] Import collections/environment
- [ ] Set baseUrl and authToken
- [ ] Create/close a consultation
- [ ] Rate the consultation (should succeed)
- [ ] Try rating again (should fail - duplicate)
- [ ] Get rating details (should show rating)
- [ ] Check vet list (should show updated average)

**Rating system is now ready for testing!** 🚀