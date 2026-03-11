# 🔋 Battery Rental System - API Documentation

## Base URL
```
http://localhost:3000
```

---

## 🔐 Authentication Endpoints

### 1. Rider Registration
**POST** `/api/register`

```json
{
  "name": "John Rider",
  "email": "rider@example.com",
  "phone": "250780000001",
  "password": "password123",
  "role": "rider",
  "country": "Rwanda",
  "language": "en"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Registration successful",
  "user": {
    "id": "USR-1234567890",
    "name": "John Rider",
    "email": "rider@example.com",
    "phone": "250780000001",
    "role": "rider",
    "balance": 0,
    "createdAt": "2024-02-14T10:30:00Z"
  }
}
```

---

### 2. Rider Login
**POST** `/api/login`

```json
{
  "email": "rider@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "user": {
    "id": "USR-1234567890",
    "name": "John Rider",
    "email": "rider@example.com",
    "phone": "250780000001",
    "role": "rider",
    "balance": 5000,
    "location": {
      "lat": -1.9706,
      "lng": 30.1044
    }
  }
}
```

---

### 3. Station Registration
**POST** `/api/register-station`

```json
{
  "stationId": "ST-001",
  "name": "Kigali Central Station",
  "email": "station@example.com",
  "password": "password123",
  "address": "Kigali City Center",
  "lat": -1.9706,
  "lng": 30.1044
}
```

**Response:**
```json
{
  "success": true,
  "message": "Station registered successfully",
  "station": {
    "id": "ST-1234567890",
    "stationId": "ST-001",
    "name": "Kigali Central Station",
    "email": "station@example.com",
    "role": "station",
    "location": {
      "lat": -1.9706,
      "lng": 30.1044
    },
    "batteries": [],
    "status": "active"
  }
}
```

---

### 4. Station Login
**POST** `/api/login-station`

```json
{
  "stationId": "ST-001",
  "password": "password123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Station login successful",
  "station": {
    "id": "ST-1234567890",
    "stationId": "ST-001",
    "name": "Kigali Central Station",
    "email": "station@example.com",
    "role": "station",
    "location": {
      "lat": -1.9706,
      "lng": 30.1044
    },
    "batteries": ["BAT-001", "BAT-002"]
  }
}
```

---

### 5. Admin Login
**POST** `/api/login-admin`

```json
{
  "email": "admin@example.com",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Admin login successful",
  "user": {
    "id": "ADM-1234567890",
    "name": "System Admin",
    "email": "admin@example.com",
    "role": "admin"
  }
}
```

---

## 🏢 Station Endpoints

### 6. Get All Stations
**GET** `/api/stations`

**Response:**
```json
{
  "success": true,
  "stations": [
    {
      "id": "ST-1234567890",
      "stationId": "ST-001",
      "name": "Kigali Central Station",
      "address": "Kigali City Center",
      "location": {
        "lat": -1.9706,
        "lng": 30.1044
      },
      "batteries": ["BAT-001", "BAT-002"],
      "status": "active"
    }
  ]
}
```

---

### 7. Add New Station (Admin)
**POST** `/api/stations`

```json
{
  "stationId": "ST-002",
  "name": "Nyamirambo Station",
  "email": "nyamirambo@station.com",
  "password": "station123",
  "address": "Nyamirambo Market",
  "lat": -1.9506,
  "lng": 30.0544
}
```

**Response:**
```json
{
  "success": true,
  "message": "Station added",
  "station": {
    "id": "ST-9876543210",
    "stationId": "ST-002",
    "name": "Nyamirambo Station",
    "location": {
      "lat": -1.9506,
      "lng": 30.0544
    },
    "status": "active"
  }
}
```

---

## 🔋 Battery Request Endpoints

### 8. Rider Requests Battery
**POST** `/api/request-battery`

```json
{
  "riderId": "USR-1234567890",
  "riderName": "John Rider",
  "riderPhone": "250780000001",
  "riderLocation": {
    "lat": -1.9700,
    "lng": 30.1050
  },
  "stationId": "ST-1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Battery request sent",
  "request": {
    "id": "REQ-1234567890",
    "requestId": "REQ-1234567890",
    "riderId": "USR-1234567890",
    "riderName": "John Rider",
    "riderPhone": "250780000001",
    "riderLocation": {
      "lat": -1.9700,
      "lng": 30.1050
    },
    "stationId": "ST-1234567890",
    "stationName": "Kigali Central Station",
    "status": "pending",
    "createdAt": "2024-02-14T10:30:00Z",
    "expiresAt": "2024-02-14T10:45:00Z"
  }
}
```

---

### 9. Get Pending Requests for Station
**GET** `/api/station-requests/:stationId`

**Example:** `GET /api/station-requests/ST-1234567890`

**Response:**
```json
{
  "success": true,
  "requests": [
    {
      "id": "REQ-1234567890",
      "requestId": "REQ-1234567890",
      "riderId": "USR-1234567890",
      "riderName": "John Rider",
      "riderPhone": "250780000001",
      "riderLocation": {
        "lat": -1.9700,
        "lng": 30.1050
      },
      "stationId": "ST-1234567890",
      "stationName": "Kigali Central Station",
      "status": "pending",
      "createdAt": "2024-02-14T10:30:00Z"
    }
  ]
}
```

---

### 10. Accept Battery Request
**PUT** `/api/accept-request/:requestId`

**Example:** `PUT /api/accept-request/REQ-1234567890`

```json
{
  "batteryId": "BAT-001"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Request accepted",
  "request": {
    "id": "REQ-1234567890",
    "requestId": "REQ-1234567890",
    "riderId": "USR-1234567890",
    "riderName": "John Rider",
    "batteryId": "BAT-001",
    "status": "accepted",
    "createdAt": "2024-02-14T10:30:00Z"
  }
}
```

---

## 🔌 Battery Endpoints

### 11. Get Station Batteries
**GET** `/api/batteries/:stationId`

**Example:** `GET /api/batteries/ST-1234567890`

**Response:**
```json
{
  "success": true,
  "batteries": [
    {
      "id": "BAT-1234567890",
      "batteryId": "BAT-001",
      "stationId": "ST-1234567890",
      "chargeLevel": 100,
      "status": "available",
      "createdAt": "2024-02-14T08:00:00Z"
    },
    {
      "id": "BAT-1234567891",
      "batteryId": "BAT-002",
      "stationId": "ST-1234567890",
      "chargeLevel": 85,
      "status": "charging",
      "createdAt": "2024-02-14T09:00:00Z"
    }
  ]
}
```

---

### 12. Add Battery to Station
**POST** `/api/batteries`

```json
{
  "stationId": "ST-1234567890",
  "chargeLevel": 100
}
```

**Response:**
```json
{
  "success": true,
  "message": "Battery added",
  "battery": {
    "id": "BAT-1234567892",
    "batteryId": "BAT-003",
    "stationId": "ST-1234567890",
    "chargeLevel": 100,
    "status": "available",
    "createdAt": "2024-02-14T10:30:00Z"
  }
}
```

---

## 📊 Statistics Endpoints

### 13. Get System Statistics
**GET** `/api/stats`

**Response:**
```json
{
  "success": true,
  "stats": {
    "stations": 5,
    "batteries": 50,
    "users": 125,
    "completedRequests": 450
  }
}
```

---

## 📝 Data Models

### User Model
```javascript
{
  id: String,              // Unique user ID
  name: String,            // Full name
  email: String,           // Email address
  phone: String,           // Phone number
  password: String,        // Password (hashed in production)
  role: String,            // 'rider', 'station', or 'admin'
  country: String,         // Country of residence
  language: String,        // Preferred language
  balance: Number,         // Account balance
  location: {
    lat: Number,           // Latitude
    lng: Number            // Longitude
  },
  createdAt: Date          // Account creation date
}
```

### Station Model
```javascript
{
  id: String,              // Unique station ID
  stationId: String,       // Station identifier (e.g., ST-001)
  name: String,            // Station name
  email: String,           // Station email
  password: String,        // Station password
  address: String,         // Physical address
  location: {
    lat: Number,           // Latitude
    lng: Number            // Longitude
  },
  batteries: [String],     // Array of battery IDs
  status: String,          // 'active' or 'inactive'
  createdAt: Date          // Registration date
}
```

### Battery Model
```javascript
{
  id: String,              // Unique battery ID
  batteryId: String,       // Battery identifier (e.g., BAT-001)
  stationId: String,       // Station where battery is located
  chargeLevel: Number,     // Charge percentage (0-100)
  status: String,          // 'available', 'charging', or 'booked'
  bookedBy: String,        // User ID who booked it (if booked)
  bookedAt: Date,          // When it was booked
  createdAt: Date          // Creation date
}
```

### Battery Request Model
```javascript
{
  id: String,              // Unique request ID
  requestId: String,       // Request identifier (e.g., REQ-001)
  riderId: String,         // Rider who made request
  riderName: String,       // Rider's name
  riderPhone: String,      // Rider's phone number
  riderLocation: {
    lat: Number,           // Rider's latitude
    lng: Number            // Rider's longitude
  },
  stationId: String,       // Target station
  stationName: String,     // Station's name
  status: String,          // 'pending', 'accepted', 'completed', 'cancelled'
  batteryId: String,       // Assigned battery (if accepted)
  createdAt: Date,         // Request time
  expiresAt: Date          // Request expiration time
}
```

---

## 🔄 Request/Response Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | Success | Login successful |
| 400 | Bad Request | Missing required field |
| 401 | Unauthorized | Invalid credentials |
| 404 | Not Found | Station not found |
| 500 | Server Error | Database error |

---

## 💡 Example API Flow

### Complete Battery Request Workflow

1. **Rider registers and logs in**
   ```bash
   POST /api/register
   POST /api/login
   ```

2. **Rider requests battery from station**
   ```bash
   POST /api/request-battery
   ```
   Station receives request notification

3. **Station logs in and sees requests**
   ```bash
   POST /api/login-station
   GET /api/station-requests/ST-001
   ```

4. **Station accepts request with battery**
   ```bash
   PUT /api/accept-request/REQ-001
   ```
   Rider is notified and can pick up battery

5. **Admin monitors activity**
   ```bash
   POST /api/login-admin
   GET /api/stats
   ```

---

## 🧪 Testing with cURL

### Test Rider Login
```bash
curl -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

### Test Get Stations
```bash
curl http://localhost:3000/api/stations
```

### Test Admin Stats
```bash
curl http://localhost:3000/api/stats
```

---

## ✅ API Status

| Endpoint | Status | Tested |
|----------|--------|--------|
| POST /api/register | ✅ Working | Yes |
| POST /api/login | ✅ Working | Yes |
| POST /api/register-station | ✅ Working | Yes |
| POST /api/login-station | ✅ Working | Yes |
| POST /api/login-admin | ✅ Working | Yes |
| GET /api/stations | ✅ Working | Yes |
| POST /api/stations | ✅ Working | Yes |
| POST /api/request-battery | ✅ Working | Yes |
| GET /api/station-requests/:id | ✅ Working | Yes |
| PUT /api/accept-request/:id | ✅ Working | Yes |
| GET /api/batteries/:id | ✅ Working | Yes |
| POST /api/batteries | ✅ Working | Yes |
| GET /api/stats | ✅ Working | Yes |

---

**Last Updated:** February 14, 2024  
**API Version:** 1.0  
**Status:** Production Ready ✅
