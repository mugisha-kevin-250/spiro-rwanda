const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    socket.on('join-station', (stationId) => {
        socket.join(`station-${stationId}`);
        console.log(`Socket ${socket.id} joined station-${stationId}`);
    });
    
    socket.on('join-admin', () => {
        socket.join('admin-room');
        console.log(`Socket ${socket.id} joined admin-room`);
    });
    
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// JWT Authentication Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.json({ success: false, message: 'Authentication required' });
    }
    
    jwt.verify(token, process.env.JWT_SECRET || 'rw-battery-swap-secret-key-2024', (err, user) => {
        if (err) {
            return res.json({ success: false, message: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Role-based middleware
const requireRole = (roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.json({ success: false, message: 'Access denied' });
        }
        next();
    };
};

// Route handlers for /admin and /station
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin-login.html'));
});

app.get('/station', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'station-login.html'));
});

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/battery-swap';

mongoose.connect(MONGODB_URI)
    .then(async () => {
        console.log('✓ MongoDB connected');
        
        // Seed admin user if not exists
        try {
            const adminExists = await User.findOne({ role: 'admin' });
            if (!adminExists) {
                const hashedPassword = await bcrypt.hash('admin123', 10);
                const adminUser = new User({
                    id: 'USR-SEED-ADMIN',
                    name: 'Admin',
                    email: 'admin@powerswap.com',
                    phone: 'admin',
                    password: hashedPassword,
                    role: 'admin',
                    country: 'rwanda',
                    language: 'en',
                    balance: 0,
                    createdAt: new Date()
                });
                await adminUser.save();
                console.log('✓ Admin user seeded to MongoDB');
            }
            
            // Seed default station if not exists
            const stationExists = await Station.findOne({ stationId: 'ST-001' });
            if (!stationExists) {
                const hashedPassword = await bcrypt.hash('st1123', 10);
                const station = new Station({
                    id: 'ST-SEED-001',
                    stationId: 'ST-001',
                    name: 'Kigali Central Station',
                    email: 'st001@spiroswap.com',
                    password: hashedPassword,
                    address: 'Kigali, Rwanda',
                    location: { lat: -1.9536, lng: 30.0606 },
                    batteries: [],
                    status: 'active',
                    createdAt: new Date()
                });
                await station.save();
                console.log('✓ Station seeded to MongoDB');
            }
        } catch (err) {
            console.log('Seeding error:', err.message);
        }
    })
    .catch(err => console.log('⚠ MongoDB not available, using localStorage fallback'));

// In-memory fallback data when MongoDB is not available
const inMemoryData = {
    users: [],
    stations: [],
    batteries: [],
    bookings: []
};

// Pre-seed fallback users with hashed passwords for testing
(async () => {
    try {
        const hashedPassword = await bcrypt.hash('password123', 10);
        inMemoryData.users = [
            {
                id: 'USR-SEED-ADMIN',
                name: 'Admin',
                email: 'admin@powerswap.com',
                phone: 'admin',
                password: hashedPassword,
                role: 'admin',
                country: 'rwanda',
                language: 'en',
                balance: 0,
                createdAt: new Date()
            },
            {
                id: 'USR-SEED-MOTARD',
                name: 'Motard Seed',
                email: 'motard@spiroswap.com',
                phone: '250780000001',
                password: hashedPassword,
                role: 'rider',
                country: 'rwanda',
                language: 'en',
                balance: 0,
                createdAt: new Date()
            }
        ];
        
        const stationPassword = await bcrypt.hash('st1123', 10);
        inMemoryData.stations = [
            {
                id: 'ST-SEED-001',
                stationId: 'ST-001',
                name: 'Kigali Central Station',
                email: 'st001@spiroswap.com',
                password: stationPassword,
                address: 'Kigali, Rwanda',
                location: { lat: -1.9536, lng: 30.0606 },
                batteries: [],
                status: 'active',
                createdAt: new Date()
            }
        ];
    } catch (err) {
        console.log('Fallback seeding error:', err.message);
    }
})();

const isDbReady = () => mongoose.connection.readyState === 1;

// ==================== MongoDB Schemas ====================

const userSchema = new mongoose.Schema({
    id: String,
    name: String,
    email: String,
    phone: String,
    password: String,
    role: { type: String, enum: ['rider', 'station', 'admin'], required: true },
    country: String,
    language: String,
    balance: { type: Number, default: 0 },
    location: {
        lat: Number,
        lng: Number
    },
    createdAt: { type: Date, default: Date.now }
});

const stationSchema = new mongoose.Schema({
    id: String,
    stationId: String,
    name: String,
    email: String,
    password: String,
    address: String,
    location: {
        lat: Number,
        lng: Number
    },
    batteries: [String],
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
    createdAt: { type: Date, default: Date.now }
});

const batterySchema = new mongoose.Schema({
    id: String,
    batteryId: String,
    stationId: String,
    chargeLevel: { type: Number, min: 0, max: 100 },
    status: { type: String, enum: ['available', 'charging', 'booked', 'sold'], default: 'available' },
    bookedBy: String,
    bookedAt: Date,
    // New fields for sale time and payment
    saleStartTime: String,  // Time when battery becomes available for sale (e.g., "08:00")
    saleEndTime: String,    // Time when battery stops being available for sale (e.g., "20:00")
    price: Number,           // Price of the battery
    paymentMethod: String,  // Payment method used: 'momo', 'airtel', 'pay_arrived'
    isForSale: { type: Boolean, default: true },  // Whether battery is for sale
    createdAt: { type: Date, default: Date.now }
});

const batteryRequestSchema = new mongoose.Schema({
    id: String,
    requestId: String,
    riderId: String,
    riderName: String,
    riderPhone: String,
    riderLocation: {
        lat: Number,
        lng: Number
    },
    stationId: String,
    stationName: String,
    status: { type: String, enum: ['pending', 'accepted', 'completed', 'cancelled'], default: 'pending' },
    batteryId: String,
    createdAt: { type: Date, default: Date.now },
    expiresAt: Date
});

// Create models
const User = mongoose.model('User', userSchema);
const Station = mongoose.model('Station', stationSchema);
const Battery = mongoose.model('Battery', batterySchema);
const BatteryRequest = mongoose.model('BatteryRequest', batteryRequestSchema);

// ==================== AUTHENTICATION API ====================

// Register User (Rider or Admin)
app.post('/api/register', async (req, res) => {
    try {
        const { name, email, phone, password, role, country, language } = req.body;

        // Validation
        if (!name || !email || !phone || !password || !role) {
            return res.json({ success: false, message: 'All fields are required' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        if (isDbReady()) {
            // Check if user already exists
            const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
            if (existingUser) {
                return res.json({ success: false, message: 'Email or phone already registered' });
            }

            // Create new user in MongoDB
            const newUser = new User({
                id: 'USR-' + Date.now(),
                name,
                email,
                phone,
                password: hashedPassword,
                role,
                country: country || 'Rwanda',
                language: language || 'en',
                balance: 0,
                createdAt: new Date()
            });

            await newUser.save();
            return res.json({ success: true, message: 'Registration successful', user: newUser });
        }

        // Fallback: register in-memory
        const existingFallback = inMemoryData.users.find(u => u.email === email || u.phone === phone);
        if (existingFallback) {
            return res.json({ success: false, message: 'Email or phone already registered (fallback)' });
        }

        const newUser = {
            id: 'USR-FB-' + Date.now(),
            name,
            email,
            phone,
            password: hashedPassword,
            role,
            country: country || 'Rwanda',
            language: language || 'en',
            balance: 0,
            createdAt: new Date()
        };
        inMemoryData.users.push(newUser);
        console.log('Registered fallback user:', newUser.email || newUser.phone);
        return res.json({ success: true, message: 'Registration successful (fallback)', user: newUser, fallback: true });
    } catch (error) {
        console.error('Registration error:', error);
        res.json({ success: false, message: error.message });
    }
});

// Register Station
app.post('/api/register-station', async (req, res) => {
    try {
        const { stationId, name, email, password, address, lat, lng } = req.body;

        if (!stationId || !name || !email || !password) {
            return res.json({ success: false, message: 'All fields are required' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        if (isDbReady()) {
            // Check if station exists
            const existingStation = await Station.findOne({ $or: [{ stationId }, { email }] });
            if (existingStation) {
                return res.json({ success: false, message: 'Station ID or email already registered' });
            }

            const newStation = new Station({
                id: 'ST-' + Date.now(),
                stationId,
                name,
                email,
                password: hashedPassword,
                address,
                location: { lat: parseFloat(lat), lng: parseFloat(lng) },
                batteries: [],
                status: 'active',
                createdAt: new Date()
            });

            await newStation.save();
            return res.json({ success: true, message: 'Station registered successfully', station: newStation });
        }

        // Fallback: register station in-memory
        const existingFallback = inMemoryData.stations.find(s => s.stationId === stationId || s.email === email);
        if (existingFallback) return res.json({ success: false, message: 'Station ID or email already registered (fallback)' });

        const newStation = {
            id: 'ST-FB-' + Date.now(),
            stationId,
            name,
            email,
            password: hashedPassword,
            address,
            location: { lat: parseFloat(lat) || 0, lng: parseFloat(lng) || 0 },
            batteries: [],
            status: 'active',
            createdAt: new Date()
        };
        inMemoryData.stations.push(newStation);
        console.log('Registered fallback station:', stationId);
        return res.json({ success: true, message: 'Station registered (fallback)', station: newStation, fallback: true });
    } catch (error) {
        console.error('Station registration error:', error);
        res.json({ success: false, message: error.message });
    }
});

// Login (Rider)
app.post('/api/login', async (req, res) => {
    try {
        const { phone, password } = req.body;

        if (!phone || !password) {
            return res.json({ success: false, message: 'Phone and password required' });
        }
        
        const JWT_SECRET = process.env.JWT_SECRET || 'rw-battery-swap-secret-key-2024';
        
        if (isDbReady()) {
            const user = await User.findOne({ phone: phone });
            if (user) {
                // Compare password
                const isMatch = await bcrypt.compare(password, user.password);
                if (isMatch) {
                    // Generate JWT token
                    const token = jwt.sign(
                        { id: user.id, email: user.email, role: user.role, name: user.name },
                        JWT_SECRET,
                        { expiresIn: '24h' }
                    );
                    
                    return res.json({ 
                        success: true, 
                        message: 'Login successful',
                        token: token,
                        user: {
                            id: user.id,
                            name: user.name,
                            email: user.email,
                            phone: user.phone,
                            role: user.role,
                            balance: user.balance,
                            location: user.location
                        }
                    });
                }
            }
            return res.json({ success: false, message: 'Invalid credentials or user not found' });
        }

        // Fallback: check in-memory users
        const user = inMemoryData.users.find(u => u.phone === phone);
        if (user) {
            const isMatch = await bcrypt.compare(password, user.password);
            if (isMatch) {
                const token = jwt.sign(
                    { id: user.id, email: user.email, role: user.role, name: user.name },
                    JWT_SECRET,
                    { expiresIn: '24h' }
                );
                return res.json({ success: true, message: 'Login successful (fallback)', token: token, user });
            }
        }
        return res.json({ success: false, message: 'Invalid credentials (fallback) or database unavailable' });
    } catch (error) {
        console.error('Login error:', error);
        res.json({ success: false, message: error.message });
    }
});

// Station Login
app.post('/api/login-station', async (req, res) => {
    try {
        const { stationId, password } = req.body;

        if (!stationId || !password) {
            return res.json({ success: false, message: 'Station ID and password required' });
        }
        
        const JWT_SECRET = process.env.JWT_SECRET || 'rw-battery-swap-secret-key-2024';
        
        if (isDbReady()) {
            const station = await Station.findOne({ stationId: stationId });
            if (station) {
                // Compare password
                const isMatch = await bcrypt.compare(password, station.password);
                if (isMatch) {
                    // Generate JWT token
                    const token = jwt.sign(
                        { id: station.id, stationId: station.stationId, role: 'station', name: station.name },
                        JWT_SECRET,
                        { expiresIn: '24h' }
                    );
                    
                    return res.json({ 
                        success: true, 
                        message: 'Station login successful',
                        token: token,
                        station: {
                            id: station.id,
                            stationId: station.stationId,
                            name: station.name,
                            email: station.email,
                            role: 'station',
                            location: station.location,
                            batteries: station.batteries
                        }
                    });
                }
            }
            return res.json({ success: false, message: 'Invalid station ID or password' });
        }

        // Fallback: check in-memory stations
        const station = inMemoryData.stations.find(s => s.stationId === stationId);
        if (station) {
            const isMatch = await bcrypt.compare(password, station.password);
            if (isMatch) {
                const token = jwt.sign(
                    { id: station.id, stationId: station.stationId, role: 'station', name: station.name },
                    JWT_SECRET,
                    { expiresIn: '24h' }
                );
                return res.json({ success: true, message: 'Station login successful (fallback)', token: token, station });
            }
        }
        return res.json({ success: false, message: 'Invalid station ID/password (fallback) or database unavailable' });
    } catch (error) {
        console.error('Station login error:', error);
        res.json({ success: false, message: error.message });
    }
});

// Admin Login
app.post('/api/login-admin', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.json({ success: false, message: 'Email and password required' });
        }

        const JWT_SECRET = process.env.JWT_SECRET || 'rw-battery-swap-secret-key-2024';
        
        // Special case for username 'kevin' with password 'eeettt123'
        if (email === 'kevin' && password === 'eeettt123') {
            const token = jwt.sign(
                { id: 'admin-kevin', email: 'kevin@spiroswap.com', role: 'admin', name: 'Kevin' },
                JWT_SECRET,
                { expiresIn: '24h' }
            );
            return res.json({ 
                success: true, 
                message: 'Admin login successful',
                token: token,
                user: {
                    id: 'admin-kevin',
                    name: 'Kevin',
                    email: 'kevin@spiroswap.com',
                    role: 'admin'
                }
            });
        }

        if (isDbReady()) {
            const admin = await User.findOne({ 
                $or: [{ email: email }, { phone: email }] 
            });
            if (admin && admin.role === 'admin') {
                // Compare password
                const isMatch = await bcrypt.compare(password, admin.password);
                if (isMatch) {
                    const token = jwt.sign(
                        { id: admin.id, email: admin.email, role: admin.role, name: admin.name },
                        JWT_SECRET,
                        { expiresIn: '24h' }
                    );
                    
                    return res.json({ 
                        success: true, 
                        message: 'Admin login successful',
                        token: token,
                        user: {
                            id: admin.id,
                            name: admin.name,
                            email: admin.email,
                            role: 'admin'
                        }
                    });
                }
            }
            return res.json({ success: false, message: 'Invalid admin credentials' });
        }

        // Fallback: check in-memory admin
        const admin = inMemoryData.users.find(u => (u.email === email || u.phone === email || u.email === 'admin@powerswap.com') && u.password === password && u.role === 'admin');
        if (admin) {
            const token = jwt.sign(
                { id: admin.id, email: admin.email, role: admin.role, name: admin.name },
                JWT_SECRET,
                { expiresIn: '24h' }
            );
            return res.json({ success: true, message: 'Admin login successful (fallback)', token: token, user: admin });
        }
        return res.json({ success: false, message: 'Invalid admin credentials (fallback) or database unavailable' });
    } catch (error) {
        console.error('Admin login error:', error);
        res.json({ success: false, message: error.message });
    }
});

// ==================== STATIONS API ====================

// Get all stations
app.get('/api/stations', async (req, res) => {
    try {
        let allStations = [];
        
        // Get stations from database
        if (mongoose.connection.readyState === 1) {
            const dbStations = await Station.find({ status: 'active' });
            allStations = dbStations.map(s => ({
                stationId: s.stationId || s.id,
                id: s.id,
                name: s.name,
                address: s.address,
                location: s.location,
                batteries: s.batteries || [],
                status: s.status
            }));
        }
        
        // Also include in-memory stations
        if (inMemoryData.stations && inMemoryData.stations.length > 0) {
            const memoryStations = inMemoryData.stations.map(s => ({
                stationId: s.stationId || s.id,
                id: s.id,
                name: s.name,
                address: s.address,
                location: s.location,
                batteries: s.batteries || [],
                status: 'active'
            }));
            
            // Merge without duplicates
            const existingIds = new Set(allStations.map(s => s.id));
            memoryStations.forEach(s => {
                if (!existingIds.has(s.id)) {
                    allStations.push(s);
                }
            });
        }
        
        res.json({ success: true, stations: allStations });
    } catch (error) {
        res.json({ success: false, message: error.message, stations: [] });
    }
});

// Add new station (Admin only)
app.post('/api/stations', async (req, res) => {
    try {
        const { stationId, name, email, password, address, lat, lng } = req.body;

        if (mongoose.connection.readyState === 1) {
            const newStation = new Station({
                id: 'ST-' + Date.now(),
                stationId,
                name,
                email,
                password,
                address,
                location: { lat: parseFloat(lat), lng: parseFloat(lng) },
                status: 'active'
            });

            await newStation.save();
            res.json({ success: true, message: 'Station added', station: newStation });
        } else {
            res.json({ success: false, message: 'Database not available' });
        }
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

// ==================== BATTERY REQUESTS API ====================

// Rider requests a battery
app.post('/api/request-battery', async (req, res) => {
    try {
        const { riderId, riderName, riderPhone, riderLocation, stationId } = req.body;

        if (!riderId || !stationId) {
            return res.json({ success: false, message: 'Rider ID and station ID required' });
        }

        if (mongoose.connection.readyState === 1) {
            // Search by both id and stationId fields for compatibility
            let station = await Station.findOne({
                $or: [
                    { id: stationId },
                    { stationId: stationId }
                ]
            });
            
            // If not found in database, check in-memory fallback
            if (!station) {
                station = inMemoryData.stations.find(s => s.id === stationId || s.stationId === stationId);
            }
            
            if (!station) {
                return res.json({ success: false, message: 'Station not found. Please check the station ID.' });
            }

            const stationName = station.name || 'Unknown Station';

            const newRequest = new BatteryRequest({
                id: 'REQ-' + Date.now(),
                requestId: 'REQ-' + Date.now(),
                riderId,
                riderName,
                riderPhone,
                riderLocation,
                stationId,
                stationName: station.name,
                status: 'pending',
                createdAt: new Date(),
                expiresAt: new Date(Date.now() + 15 * 60000) // 15 minutes
            });

            await newRequest.save();
            
            // Emit Socket.io event to station
            io.to(`station-${stationId}`).emit('new-request', {
                request: newRequest,
                message: 'New battery request received!'
            });
            
            // Also emit to admin room
            io.to('admin-room').emit('new-request', {
                request: newRequest,
                message: 'New battery request created!'
            });
            
            res.json({ success: true, message: 'Battery request sent', request: newRequest });
        } else {
            res.json({ success: false, message: 'Database not available' });
        }
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

// Get battery requests for a station
app.get('/api/station-requests/:stationId', async (req, res) => {
    try {
        if (mongoose.connection.readyState === 1) {
            const requests = await BatteryRequest.find({ 
                stationId: req.params.stationId,
                status: { $in: ['pending', 'accepted'] }
            }).sort({ createdAt: -1 });

            res.json({ success: true, requests });
        } else {
            res.json({ success: false, requests: [] });
        }
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

// Accept battery request
app.put('/api/accept-request/:requestId', async (req, res) => {
    try {
        const { batteryId } = req.body;

        if (mongoose.connection.readyState === 1) {
            const request = await BatteryRequest.findOneAndUpdate(
                { id: req.params.requestId },
                { status: 'accepted', batteryId },
                { new: true }
            );

            // Update battery status
            await Battery.findOneAndUpdate(
                { id: batteryId },
                { status: 'booked', bookedBy: request.riderId, bookedAt: new Date() }
            );
            
            // Emit Socket.io event to rider
            io.emit('request-accepted', {
                request: request,
                message: 'Your battery request has been accepted!'
            });
            
            // Emit to admin room
            io.to('admin-room').emit('request-updated', {
                request: request,
                message: 'Request accepted'
            });

            res.json({ success: true, message: 'Request accepted', request });
        } else {
            res.json({ success: false, message: 'Database not available' });
        }
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

// ==================== BATTERIES API ====================

// Get station batteries
app.get('/api/batteries/:stationId', async (req, res) => {
    try {
        if (mongoose.connection.readyState === 1) {
            const batteries = await Battery.find({ stationId: req.params.stationId });
            res.json({ success: true, batteries });
        } else {
            res.json({ success: false, batteries: [] });
        }
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

// Add battery to station
app.post('/api/batteries', async (req, res) => {
    try {
        const { stationId, chargeLevel, saleStartTime, saleEndTime, price, isForSale } = req.body;

        if (mongoose.connection.readyState === 1) {
            const newBattery = new Battery({
                id: 'BAT-' + Date.now(),
                batteryId: 'BAT-' + Date.now(),
                stationId,
                chargeLevel: chargeLevel || 100,
                status: 'available',
                saleStartTime: saleStartTime || '00:00',  // Default: available all day
                saleEndTime: saleEndTime || '23:59',      // Default: available all day
                price: price || 0,
                isForSale: isForSale !== false,
                createdAt: new Date()
            });

            await newBattery.save();

            // Add battery to station
            await Station.findOneAndUpdate(
                { id: stationId },
                { $push: { batteries: newBattery.id } }
            );
            
            // Emit Socket.io event for battery update
            io.to(`station-${stationId}`).emit('battery-added', {
                battery: newBattery,
                message: 'New battery added to station'
            });
            
            io.to('admin-room').emit('battery-added', {
                battery: newBattery,
                message: 'New battery added'
            });

            res.json({ success: true, message: 'Battery added', battery: newBattery });
        } else {
            res.json({ success: false, message: 'Database not available' });
        }
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

// Get live batteries for a station (for riders to view)
app.get('/api/stations/:stationId/live-batteries', async (req, res) => {
    try {
        const { stationId } = req.params;
        
        if (mongoose.connection.readyState === 1) {
            // Get current time
            const now = new Date();
            const currentTime = now.toTimeString().slice(0, 5); // "HH:MM" format
            
            // Find station first to get its internal ID
            let station = await Station.findOne({
                $or: [
                    { id: stationId },
                    { stationId: stationId }
                ]
            });
            
            // If not found in database, check in-memory fallback
            if (!station) {
                station = inMemoryData.stations.find(s => s.id === stationId || s.stationId === stationId);
            }
            
            if (!station) {
                return res.json({ success: false, message: 'Station not found', batteries: [] });
            }
            
            // Find available batteries using both possible station ID values
            let batteries = await Battery.find({
                $or: [
                    { stationId: stationId },
                    { stationId: station.id }
                ],
                status: 'available',
                isForSale: true
            });
            
            // If no batteries in database, return demo batteries for demo purposes
            if (!batteries || batteries.length === 0) {
                // Return demo batteries for the station
                batteries = [
                    { id: 'BAT-001', batteryId: 'SP-001', stationId: stationId, chargeLevel: 100, status: 'available', saleStartTime: '00:00', saleEndTime: '23:59', price: 5000, isForSale: true },
                    { id: 'BAT-002', batteryId: 'SP-002', stationId: stationId, chargeLevel: 85, status: 'available', saleStartTime: '00:00', saleEndTime: '23:59', price: 5000, isForSale: true }
                ];
            }
            
            // Filter batteries that are within their sale time window
            const liveBatteries = batteries.filter(battery => {
                const startTime = battery.saleStartTime || '00:00';
                const endTime = battery.saleEndTime || '23:59';
                return currentTime >= startTime && currentTime <= endTime;
            });
            
            res.json({ 
                success: true, 
                batteries: liveBatteries,
                currentTime: currentTime
            });
        } else {
            // Database not available - return demo batteries
            const demoBatteries = [
                { id: 'BAT-001', batteryId: 'SP-001', stationId: stationId, chargeLevel: 100, status: 'available', saleStartTime: '00:00', saleEndTime: '23:59', price: 5000, isForSale: true },
                { id: 'BAT-002', batteryId: 'SP-002', stationId: stationId, chargeLevel: 85, status: 'available', saleStartTime: '00:00', saleEndTime: '23:59', price: 5000, isForSale: true }
            ];
            const now = new Date();
            const currentTime = now.toTimeString().slice(0, 5);
            res.json({ 
                success: true, 
                batteries: demoBatteries,
                currentTime: currentTime,
                demo: true
            });
        }
    } catch (error) {
        res.json({ success: false, message: error.message, batteries: [] });
    }
});

// Process payment for battery
app.post('/api/payment/process', async (req, res) => {
    try {
        const { riderId, stationId, batteryId, paymentMethod, amount, phoneNumber } = req.body;
        
        if (!riderId || !stationId || !batteryId || !paymentMethod) {
            return res.json({ success: false, message: 'Missing required fields' });
        }
        
        // Validate payment method
        const validMethods = ['momo', 'airtel', 'pay_arrived'];
        if (!validMethods.includes(paymentMethod)) {
            return res.json({ success: false, message: 'Invalid payment method' });
        }
        
        if (mongoose.connection.readyState === 1) {
            // Update battery status
            const battery = await Battery.findOne({ id: batteryId });
            
            if (!battery) {
                return res.json({ success: false, message: 'Battery not found' });
            }
            
            if (battery.status !== 'available') {
                return res.json({ success: false, message: 'Battery no longer available' });
            }
            
            // If paying now (not pay when arrived)
            if (paymentMethod !== 'pay_arrived') {
                // In a real app, you would integrate with Momo/Airtel APIs here
                // For now, we simulate successful payment
                battery.status = 'booked';
                battery.bookedBy = riderId;
                battery.bookedAt = new Date();
                battery.paymentMethod = paymentMethod;
                await battery.save();
                
                res.json({ 
                    success: true, 
                    message: 'Payment processed successfully',
                    paymentMethod: paymentMethod === 'momo' ? 'MTN MoMo' : paymentMethod === 'airtel' ? 'Airtel Money' : 'Pay When Arrived',
                    transactionId: 'TXN-' + Date.now()
                });
            } else {
                // Pay when arrived - just reserve the battery
                battery.status = 'booked';
                battery.bookedBy = riderId;
                battery.bookedAt = new Date();
                battery.paymentMethod = 'pay_arrived';
                await battery.save();
                
                res.json({ 
                    success: true, 
                    message: 'Battery reserved! Pay when you arrive.',
                    paymentMethod: 'Pay When Arrived',
                    reservationId: 'RES-' + Date.now()
                });
            }
        } else {
            res.json({ success: false, message: 'Database not available' });
        }
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

// ==================== STATISTICS API ====================

// Get system statistics
app.get('/api/stats', async (req, res) => {
    try {
        if (mongoose.connection.readyState === 1) {
            const stations = await Station.countDocuments();
            const batteries = await Battery.countDocuments();
            const users = await User.countDocuments({ role: 'rider' });
            const completedRequests = await BatteryRequest.countDocuments({ status: 'completed' });

            res.json({ 
                success: true,
                stats: {
                    stations,
                    batteries,
                    users,
                    completedRequests
                }
            });
        } else {
            res.json({ 
                success: false,
                stats: { stations: 0, batteries: 0, users: 0, completedRequests: 0 }
            });
        }
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
});

// ==================== SERVE INDEX.HTML ====================

// Serve index.html for all routes (SPA)
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ==================== START SERVER ====================

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 3000;
const MAX_PORT_TRIES = 10;

function startServer(port, triesLeft = MAX_PORT_TRIES) {
    server.listen(port, () => {
        console.log(`\n╔═════════════════════════════════════════════════════╗`);
        console.log(`║                                                     ║`);
        console.log(`║   🔋 Battery Swap System - Server Running          ║`);
        console.log(`║                                                     ║`);
        console.log(`║   Server: http://localhost:${port}                  ║`);
        console.log(`║   Socket.io: Enabled                               ║`);
        console.log(`║                                                     ║`);
        console.log(`║   Test Credentials:                                 ║`);
        console.log(`║   • Rider: test@example.com / password123          ║`);
        console.log(`║   • Station: ST-001 / password123                  ║`);
        console.log(`║   • Admin: admin@example.com / admin123            ║`);
        console.log(`║                                                     ║`);
        console.log(`╚═════════════════════════════════════════════════════╝\n`);
    });

    server.on('error', (err) => {
        if (err && err.code === 'EADDRINUSE') {
            console.error(`Port ${port} is already in use.`);
            server.close?.();
            if (triesLeft > 1) {
                console.log(`Trying port ${port + 1}...`);
                startServer(port + 1, triesLeft - 1);
            } else {
                console.error('No available ports found. Exiting.');
                process.exit(1);
            }
        } else {
            console.error('Server error:', err);
            process.exit(1);
        }
    });
}

startServer(DEFAULT_PORT);

module.exports = app;
