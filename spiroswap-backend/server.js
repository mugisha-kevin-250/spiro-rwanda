const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'spiroswap-secret-key-2024';

// Middleware
app.use(cors());
app.use(express.json());

// In-memory data stores
const users = [
    { id: 1, name: 'Demo Rider', email: 'rider@demo.com', password: '$2a$10$XQxBtJ5f6FhG5QhG5QhG5OhJJJJJJJJJJJJJJJJJJJJJJJ', role: 'rider', balance: 100 },
    { id: 2, name: 'Admin User', email: 'admin@spiroswap.com', password: '$2a$10$XQxBtJ5f6FhG5QhG5QhG5OhJJJJJJJJJJJJJJJJJJJJJJJ', role: 'admin' }
];

let stations = [
    { id: 1, name: 'Kigali Central Station', status: 'Nearby', availability: 5, lat: -1.9535, lng: 30.0606, address: 'KN 3 Ave, Kigali' },
    { id: 2, name: 'Nyamirambo Swap Point', status: 'Open', availability: 3, lat: -1.9580, lng: 30.0592, address: 'Nyamirambo Market' },
    { id: 3, name: 'Gasabo Battery Hub', status: 'Nearby', availability: 8, lat: -1.9356, lng: 30.1244, address: 'Gasabo District' },
    { id: 4, name: 'Kicukiro Energy Center', status: 'Open', availability: 2, lat: -2.0006, lng: 30.1344, address: 'Kicukiro Sector' },
    { id: 5, name: 'Muhanga Swap Station', status: 'Open', availability: 6, lat: -2.0506, lng: 29.7544, address: 'Muhanga City' }
];

let reservations = [];
let batteries = [
    { id: 1, userId: 1, status: 'charged', chargeLevel: 100 },
    { id: 2, userId: 1, status: 'charging', chargeLevel: 45 }
];

let reservationIdCounter = 1;

// Auth Middleware
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ message: 'Access token required' });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Invalid token' });
        }
        req.user = user;
        next();
    });
};

// ============ AUTH ROUTES ============

// Login
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    
    const user = users.find(u => u.email === email);
    if (!user) {
        return res.status(400).json({ message: 'User not found' });
    }
    
    // For demo, accept any password that matches 'password123' or is the demo user
    const validPassword = (password === 'password123' || password === 'demo123');
    if (!validPassword) {
        return res.status(400).json({ message: 'Invalid password' });
    }
    
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    
    res.json({
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role, balance: user.balance || 0 }
    });
});

// Register
app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body;
    
    if (users.find(u => u.email === email)) {
        return res.status(400).json({ message: 'Email already registered' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
        id: users.length + 1,
        name,
        email,
        password: hashedPassword,
        role: 'rider',
        balance: 0
    };
    
    users.push(newUser);
    
    const token = jwt.sign({ id: newUser.id, email: newUser.email, role: newUser.role }, JWT_SECRET, { expiresIn: '24h' });
    
    res.json({
        token,
        user: { id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, balance: 0 }
    });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
    res.json({ message: 'Logged out successfully' });
});

// ============ STATIONS ROUTES ============

// Get all stations
app.get('/api/stations', (req, res) => {
    res.json(stations);
});

// Get station by ID
app.get('/api/stations/:id', (req, res) => {
    const station = stations.find(s => s.id === parseInt(req.params.id));
    if (!station) {
        return res.status(404).json({ message: 'Station not found' });
    }
    res.json(station);
});

// Reserve battery
app.post('/api/stations/:id/reserve', authenticateToken, (req, res) => {
    const stationId = parseInt(req.params.id);
    const station = stations.find(s => s.id === stationId);
    
    if (!station) {
        return res.status(404).json({ message: 'Station not found' });
    }
    
    if (station.availability <= 0) {
        return res.status(400).json({ message: 'No batteries available' });
    }
    
    // Decrease availability
    station.availability--;
    
    // Create reservation
    const reservation = {
        id: reservationIdCounter++,
        stationId: station.id,
        stationName: station.name,
        userId: req.user.id,
        status: 'reserved',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString()
    };
    
    reservations.push(reservation);
    
    res.json({
        message: 'Reservation successful',
        reservation,
        station
    });
});

// ============ USER ROUTES ============

// Get user info
app.get('/api/user', authenticateToken, (req, res) => {
    const user = users.find(u => u.id === req.user.id);
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, balance: user.balance || 0 });
});

// ============ HISTORY ROUTES ============

// Get reservation history
app.get('/api/history', authenticateToken, (req, res) => {
    const userReservations = reservations.filter(r => r.userId === req.user.id);
    res.json(userReservations);
});

// ============ BATTERY ROUTES ============

// Get user battery status
app.get('/api/battery', authenticateToken, (req, res) => {
    const userBattery = batteries.find(b => b.userId === req.user.id);
    if (!userBattery) {
        res.json({ status: 'none', message: 'No active battery' });
    } else {
        res.json(userBattery);
    }
});

// ============ SEARCH ROUTES ============

// Search stations
app.get('/api/search', (req, res) => {
    const { q } = req.query;
    if (!q) {
        return res.json(stations);
    }
    
    const query = q.toLowerCase();
    const results = stations.filter(s => 
        s.name.toLowerCase().includes(query) || 
        s.address.toLowerCase().includes(query)
    );
    
    res.json(results);
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   🔋 SpiroSwap Backend API                           ║
║                                                       ║
║   Server running on http://localhost:${PORT}           ║
║                                                       ║
║   API Endpoints:                                      ║
║   • POST /api/auth/login      → User login           ║
║   • POST /api/auth/register   → User registration    ║
║   • GET  /api/stations         → List stations        ║
║   • POST /api/stations/:id/reserve → Reserve battery  ║
║   • GET  /api/user             → User info           ║
║   • GET  /api/history          → Reservation history  ║
║   • GET  /api/battery          → Battery status      ║
║   • GET  /api/search?q=query   → Search stations     ║
║                                                       ║
║   Test Credentials:                                   ║
║   • rider@demo.com / password123                     ║
║   • admin@spiroswap.com / password123                ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
    `);
});
