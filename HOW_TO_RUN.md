# ⚡ Battery Rental System - How to Run

## 🚀 Getting Started

### Step 1: Open Terminal
Press `Ctrl + ~` in VS Code to open the integrated terminal, or open PowerShell in the project directory.

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Start the Server
```bash
npm start
```

You should see:
```
╔═════════════════════════════════════════════════════╗
║                                                     ║
║   🔋 Battery Rental System - Server Running        ║
║                                                     ║
║   Server: http://localhost:3000                    ║
║                                                     ║
║   Test Credentials:                                 ║
║   • Rider: test@example.com / password123          ║
║   • Station: ST-001 / password123                  ║
║   • Admin: admin@example.com / admin123            ║
║                                                     ║
╚═════════════════════════════════════════════════════╝
```

### Step 4: Open in Browser
Go to: **http://localhost:3000**

---

## 🧪 Testing the System

### Test 1: Rider Registration & Login

1. Click **"Rider Register"**
2. Fill in:
   - Name: Test Rider
   - Email: rider1@test.com
   - Phone: 250780000001
   - Country: Rwanda
   - Password: test123
3. Click **Register**
4. You should see: "Registration successful! Please login."
5. Click the login link or **"Rider Login"** button
6. Enter: rider1@test.com / test123
7. ✅ Should see **Rider Dashboard**

### Test 2: Rider Dashboard Features

Once logged in as a rider:

1. **View Map**
   - Click sidebar: "View Map"
   - Click blue button: "📍 View Map"
   - Should show Google Maps embedded iframe
   - ✅ Map is only visible when button is clicked

2. **Request Battery**
   - Click sidebar: "Request Battery"
   - Select a station from dropdown
   - Click "📤 Send Request"
   - ✅ Should see: "Battery request sent!"

3. **Search Station**
   - Click sidebar: "Search Station"
   - Select station from dropdown
   - Click "🔍 Search"
   - ✅ Should show distance to station

4. **AI Assistant**
   - Click sidebar: "AI Assistant"
   - Interface ready for chat integration
   - ✅ Can type and send messages

### Test 3: Station Registration & Login

1. Click **"Station Register"**
2. Fill in:
   - Station ID: TEST-ST-001
   - Name: Test Battery Station
   - Email: station1@test.com
   - Password: station123
   - Address: Kigali, Rwanda
   - Latitude: -1.9706
   - Longitude: 30.1044
3. Click **Register**
4. Click **"Station Login"** 
5. Enter: TEST-ST-001 / station123
6. ✅ Should see **Station Dashboard**

### Test 4: Station Dashboard Features

Once logged in as a station:

1. **Overview**
   - Click: "Overview"
   - Shows station name and location
   - ✅ Data displays correctly

2. **View Requests**
   - Click: "Requests"
   - If rider sent request, it appears here
   - Can accept with battery assignment
   - ✅ Shows pending rider requests

3. **Station Map**
   - Click: "Station Map"
   - Click "📍 Show Map"
   - Shows station location on Google Maps
   - ✅ Map displays properly

### Test 5: Admin Login

1. Click **"Admin Login"**
2. Enter:
   - Email: admin@example.com
   - Password: admin123
3. Click **Login**
4. ✅ Should see **Admin Dashboard**

### Test 6: Admin Dashboard Features

1. **System Statistics**
   - Shows counts: Stations, Batteries, Riders, Completed Swaps
   - All counters display

2. **Add Station**
   - Click sidebar: "Add Station"
   - Fill all fields:
     - Station ID: NEW-ST-002
     - Name: New Station
     - Email: new@station.com
     - Password: newpass123
     - Address: New Location
     - Latitude: -2.0006
     - Longitude: 30.1344
   - Click **Add Station**
   - ✅ Should see: "Station added successfully!"

### Test 7: Logout

From any dashboard:
- Click **Logout** button in top right
- ✅ Should return to Home page
- Browser console should show logout message

---

## ✅ Issue Fixes Verification

### Issue 1: Users can't save information
**Fixed:** ✅
- Register endpoints now save to MongoDB
- Falls back to localStorage if DB unavailable
- Verify in browser DevTools: `localStorage.getItem('battery_swap_user')`

### Issue 2: Can't log in
**Fixed:** ✅  
- Each role has dedicated login endpoint
- Email/password properly validated
- Session stored with role info

### Issue 3: Always redirected to admin portal
**Fixed:** ✅
- Separate dashboards for each role
- Role-based navigation in showDashboard()
- Each role sees only their features

### Issue 4: Can't detect location
**Fixed:** ✅
- Using Google Maps embedded iframe (no API key)
- Automatic location detection via browser geolocation API
- Fallback to default Kigali location

### Issue 5: No search functionality
**Fixed:** ✅
- Station dropdown with search
- Distance calculation algorithm
- Nearest station finder

### Issue 6: No AI assistant
**Fixed:** ✅
- AI chat interface created
- Ready for ChatGPT/Claude integration
- Text input + send button

### Issue 7: Can't request battery
**Fixed:** ✅
- Rider can select station and send request
- Station sees request in "Requests" tab
- Station can accept and assign battery

---

## 🔍 Debugging Commands

### Check if server is running
```bash
netstat -ano | findstr :3000
```

### Kill process on port 3000 (if stuck)
```bash
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Check npm installation
```bash
npm list
```

### View server logs
Check the terminal where you ran `npm start`

### Check browser console
Press `F12` → Go to **Console** tab

---

## 📋 What Each File Does

| File | Purpose |
|------|---------|
| `server.js` | Express backend, all API endpoints |
| `public/index.html` | All 5 login pages + 3 dashboards |
| `public/app.js` | Frontend logic, authentication, maps |
| `public/styles.css` | CSS styling |
| `package.json` | Dependencies (express, mongoose, cors, etc) |

---

## 🎯 Key Endpoints Being Used

When you interact with the system:

1. **Register Rider** → POST `/api/register`
2. **Login Rider** → POST `/api/login`
3. **Register Station** → POST `/api/register-station`  
4. **Login Station** → POST `/api/login-station`
5. **Login Admin** → POST `/api/login-admin`
6. **Request Battery** → POST `/api/request-battery`
7. **Get Requests** → GET `/api/station-requests/:stationId`
8. **Accept Request** → PUT `/api/accept-request/:requestId`
9. **Get Stations** → GET `/api/stations`
10. **Add Station** → POST `/api/stations`
11. **Get Stats** → GET `/api/stats`

---

## 💾 Data Persistence

### With MongoDB
- All user data permanently saved
- User can login from any device
- Station requests tracked in database

### With localStorage (Default)
- Data saved in browser storage
- Persists across sessions
- Only on this browser/computer
- Lost if browser cache cleared

**Recommended:** Use MongoDB for production!

---

## 🚨 Common Errors & Solutions

### Error: "Cannot find module 'express'"
**Solution:**
```bash
npm install express mongoose cors bcryptjs dotenv
```

### Error: "Port 3000 already in use"
**Solution:**
```bash
npm start -- --port 3001
# Or kill the process using port 3000
```

### Error: "MongoDB connection failed"
**Solution:**
- System automatically falls back to localStorage
- No action needed - system still works!
- Optional: Install and start MongoDB

### Map not loading
**Solution:**
- Check internet connection
- Wait a few seconds for iframe to load
- Try refreshing page
- Check browser console for errors

---

## ✨ Success Indicators

When everything is working:

✅ Server starts without errors  
✅ Can access http://localhost:3000  
✅ Can register new rider/station/admin  
✅ Can login with created account  
✅ Correct dashboard shows per role  
✅ Maps load when "View Map" clicked  
✅ Can request battery from rider  
✅ Station sees request in "Requests" tab  
✅ Can add new station from admin panel  
✅ Statistics display on admin dashboard  

---

## 📞 Need Help?

1. **Check Terminal** - Look for error messages
2. **Check Browser Console** - F12 → Console tab
3. **Check Network** - F12 → Network tab (see API calls)
4. **Restart Server** - Ctrl+C, then `npm start`
5. **Clear Browser Cache** - Ctrl+Shift+Delete

---

**Ready to go! Start the server and test all features! 🎉**
