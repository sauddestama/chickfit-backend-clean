# Test Rating System

## 1. Create Consultation & Close
```bash
# First create consultation (as farmer)
POST https://chickfit-backend-dot-chickfit-project.et.r.appspot.com/api/consultations
Headers: Authorization: Bearer YOUR_FARMER_TOKEN
Body: {"veterinarian_id": 3}

# Send some messages
POST https://chickfit-backend-dot-chickfit-project.et.r.appspot.com/api/consultations/1/messages
Headers: Authorization: Bearer YOUR_FARMER_TOKEN  
Body: {"message": "Hello, I need help"}

# Close consultation (farmer or vet can close)
PUT https://chickfit-backend-dot-chickfit-project.et.r.appspot.com/api/consultations/1/close
Headers: Authorization: Bearer YOUR_FARMER_TOKEN
```

## 2. Rate Consultation (Only Farmer Can Rate)
```bash
POST https://chickfit-backend-dot-chickfit-project.et.r.appspot.com/api/consultations/1/rate
Headers: 
  Authorization: Bearer YOUR_FARMER_TOKEN
  Content-Type: application/json
Body: 
{
    "rating": 4.5,
    "review": "Very helpful veterinarian! Quick response and great advice."
}
```

## 3. Get Rating Details
```bash
GET https://chickfit-backend-dot-chickfit-project.et.r.appspot.com/api/consultations/1/rating
Headers: Authorization: Bearer YOUR_FARMER_TOKEN
```

## 4. Check Updated Veterinarian Rating
```bash
GET https://chickfit-backend-dot-chickfit-project.et.r.appspot.com/api/users/veterinarians
# Should show updated average rating for the veterinarian
```

## Expected Responses:

### Rate Success:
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

### Get Rating:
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

## Error Cases:

### Try to Rate Before Closing:
```json
{
  "success": false,
  "message": "Can only rate closed consultations"
}
```

### Try to Rate Twice:
```json
{
  "success": false,
  "message": "You have already rated this consultation"
}
```

### Veterinarian Tries to Rate:
```json
{
  "success": false,
  "message": "Only the farmer can rate this consultation"
}
```