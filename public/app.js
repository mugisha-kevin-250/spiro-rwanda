// ==================== GLOBAL STATE ====================
let currentUser = null;
let currentRole = null;
let currentStation = null;
let stations = [];
let batteries = [];
let allRequests = [];
let userLocation = null;
let map = null;
let markers = [];
let currentReservation = null;
let reservationTimer = null;
let unreadMessages = 0;

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', async function() {
    setupEventListeners();
    checkExistingSession();
    await loadStations();
    await loadBatteries();
    setupMobileNav();
});

// ==================== EVENT LISTENERS ====================
function setupEventListeners() {
    // Rider Login
    const riderLoginForm = document.getElementById('rider-login-form');
    if (riderLoginForm) {
        riderLoginForm.addEventListener('submit', handleRiderLogin);
    }

    // Rider Register
    const riderRegisterForm = document.getElementById('rider-register-form');
    if (riderRegisterForm) {
        riderRegisterForm.addEventListener('submit', handleRiderRegister);
    }

    // Station Login
    const stationLoginForm = document.getElementById('station-login-form');
    if (stationLoginForm) {
        stationLoginForm.addEventListener('submit', handleStationLogin);
    }

    // Station Register
    const stationRegisterForm = document.getElementById('station-register-form');
    if (stationRegisterForm) {
        stationRegisterForm.addEventListener('submit', handleStationRegister);
    }

    // Admin Login
    const adminLoginForm = document.getElementById('admin-login-form');
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', handleAdminLogin);
    }

    // Navigation Links
    document.querySelectorAll('[data-nav]').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const view = this.getAttribute('data-nav');
            switchView(view);
        });
    });

    // Logout Buttons
    document.querySelectorAll('[data-logout]').forEach(btn => {
        btn.addEventListener('click', handleLogout);
    });

    // Page Transitions
    document.getElementById('to-rider-register')?.addEventListener('click', (e) => {
        e.preventDefault();
        switchPage('rider-register-page');
    });
    document.getElementById('to-rider-login')?.addEventListener('click', (e) => {
        e.preventDefault();
        switchPage('rider-login-page');
    });
    document.getElementById('to-station-login')?.addEventListener('click', (e) => {
        e.preventDefault();
        switchPage('station-login-page');
    });
    document.getElementById('to-station-register')?.addEventListener('click', (e) => {
        e.preventDefault();
        switchPage('station-register-page');
    });
    document.getElementById('to-admin-login')?.addEventListener('click', (e) => {
        e.preventDefault();
        switchPage('admin-login-page');
    });
}

// ==================== PAGE NAVIGATION ====================
function switchPage(pageId) {
    // Check for route-based login
    if (pageId === 'landing-page' || !pageId) {
        // Check URL for routes
        const path = window.location.pathname;
        if (path === '/admin') {
            switchPage('admin-login-page');
            return;
        }
        if (path === '/station') {
            switchPage('station-login-page');
            return;
        }
    }
    
    document.querySelectorAll('[data-page]').forEach(page => {
        page.style.display = 'none';
    });
    
    const page = document.querySelector(`[data-page="${pageId}"]`);
    if (page) {
        page.style.display = pageId === 'landing-page' ? 'block' : 
                             pageId.includes('login') || pageId.includes('register') ? 'flex' : 'flex';
    }
    
    // Update nav based on login status
    updateNavVisibility();
    
    // Initialize map when going to rider dashboard
    if (pageId === 'rider-dashboard' && !map) {
        setTimeout(() => initRiderMap(), 500);
    }
}

// Update nav visibility based on login status
function updateNavVisibility() {
    const navLinks = document.getElementById('nav-links');
    const guestButtons = document.getElementById('guest-buttons');
    const userButtons = document.getElementById('user-buttons');
    const landingNav = document.querySelector('.landing-nav');
    const footerLinks = document.getElementById('footer-links');
    
    if (currentUser && currentRole) {
        // User is logged in
        if (navLinks) navLinks.innerHTML = `
            <a href="#" onclick="switchView('rider-map-view'); switchPage('rider-dashboard')">Stations</a>
            <a href="#" onclick="switchView('rider-subscription-view'); switchPage('rider-dashboard')">Battery</a>
            <a href="#" onclick="switchView('rider-history-view'); switchPage('rider-dashboard')">History</a>
            <a href="#" onclick="switchView('rider-profile-view'); switchPage('rider-dashboard')">Profile</a>
        `;
        if (guestButtons) guestButtons.style.display = 'none';
        if (userButtons) userButtons.style.display = 'block';
        // Hide footer links when logged in
        if (footerLinks) footerLinks.style.display = 'none';
    } else {
        // User is not logged in - show landing page nav with smooth scroll
        if (navLinks) navLinks.innerHTML = `
            <a href="#how-it-works" onclick="event.preventDefault(); scrollToSection('how-it-works')">How It Works</a>
            <a href="#stations" onclick="event.preventDefault(); scrollToSection('stations')">Find Station</a>
            <a href="#stats" onclick="event.preventDefault(); scrollToSection('stats')">Features</a>
            <a href="#contact" onclick="event.preventDefault(); scrollToSection('contact')">Contact</a>
        `;
        if (guestButtons) guestButtons.style.display = 'block';
        if (userButtons) userButtons.style.display = 'none';
        // Show footer links when not logged in
        if (footerLinks) footerLinks.style.display = 'block';
    }
}

// Scroll to section on landing page
function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
    }
}

function showLoadingScreen(duration = 1500) {
    const loadingScreen = document.getElementById('loading-screen');
    if (loadingScreen) {
        loadingScreen.classList.remove('hidden');
        setTimeout(() => loadingScreen.classList.add('hidden'), duration);
    }
}

function switchView(viewId) {
    // Hide all views in current dashboard
    document.querySelectorAll('[data-view]').forEach(view => {
        view.style.display = 'none';
    });
    
    const view = document.querySelector(`[data-view="${viewId}"]`);
    if (view) {
        view.style.display = 'block';
    }

    // Initialize map if needed
    if (viewId === 'rider-map-view' && !map) {
        showLoadingScreen(1200);
        setTimeout(() => initRiderMap(), 1300);
    }
    
    // Load history if needed
    if (viewId === 'rider-history-view') {
        loadSwapHistory();
    }
}

function showDashboard(role) {
    if (role === 'rider') {
        const dashboard = document.getElementById('rider-dashboard');
        if (dashboard) dashboard.style.display = 'flex';
        switchView('rider-map-view');
        updateRiderUI();
        getUserLocation();
        document.getElementById('mobile-bottom-nav').style.display = 'flex';
    } else if (role === 'station') {
        const dashboard = document.getElementById('station-dashboard');
        if (dashboard) dashboard.style.display = 'flex';
        switchView('station-overview-view');
        loadStationRequests();
        updateStationUI();
    } else if (role === 'admin') {
        const dashboard = document.getElementById('admin-dashboard');
        if (dashboard) dashboard.style.display = 'flex';
        switchView('admin-stations-view');
        loadAdminStats();
        // Initialize admin map
        setTimeout(() => {
            if (!adminMap) {
                initAdminMap();
            }
        }, 500);
    }
    
    // Update nav
    updateNavVisibility();
}

// ==================== AUTHENTICATION ====================
async function handleRiderLogin(e) {
    e.preventDefault();
    
    const phone = document.getElementById('rider-login-phone').value.trim();
    const password = document.getElementById('rider-login-password').value;

    if (!phone || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone, password, role: 'rider' })
        });

        const data = await response.json();
        
        if (response.ok) {
            currentUser = data.user;
            currentRole = 'rider';
            localStorage.setItem('battery_swap_user', JSON.stringify(currentUser));
            localStorage.setItem('battery_swap_role', currentRole);
            showToast('Login successful!', 'success');
            switchPage('rider-dashboard');
            showDashboard('rider');
        } else {
            showToast(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        // Demo mode - simulate login
        currentUser = { id: 'demo-rider', name: 'Demo Rider', phone: phone, role: 'rider' };
        currentRole = 'rider';
        localStorage.setItem('battery_swap_user', JSON.stringify(currentUser));
        localStorage.setItem('battery_swap_role', currentRole);
        showToast('Demo mode: Login successful!', 'success');
        switchPage('rider-dashboard');
        showDashboard('rider');
        updateNavVisibility();
    }
}

async function handleRiderRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('rider-reg-name').value.trim();
    const motoId = document.getElementById('rider-reg-moto-id').value.trim();
    const phone = document.getElementById('rider-reg-phone').value.trim();
    const email = document.getElementById('rider-reg-email').value.trim();
    const password = document.getElementById('rider-reg-password').value;
    const profilePic = document.getElementById('profile-pic-preview').src;

    if (!name || !phone || !email || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }

    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, motoId, phone, email, password, role: 'rider', profilePic })
        });

        const data = await response.json();
        
        if (response.ok) {
            showToast('Registration successful! Please login.', 'success');
            switchPage('rider-login-page');
        } else {
            showToast(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        // Demo mode - simulate registration
        showToast('Demo mode: Registration successful!', 'success');
        switchPage('rider-login-page');
    }
}

async function handleStationLogin(e) {
    e.preventDefault();
    
    const stationId = document.getElementById('station-login-id').value.trim();
    const password = document.getElementById('station-login-password').value;

    if (!stationId || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }

    try {
        const response = await fetch('/api/station/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stationId, password })
        });

        const data = await response.json();
        
        if (response.ok) {
            currentStation = data.station;
            currentRole = 'station';
            localStorage.setItem('battery_swap_user', JSON.stringify(currentStation));
            localStorage.setItem('battery_swap_role', currentRole);
            localStorage.setItem('battery_swap_station', JSON.stringify(currentStation));
            showToast('Login successful!', 'success');
            switchPage('station-dashboard');
            showDashboard('station');
        } else {
            showToast(data.message || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        // Demo mode
        currentStation = { id: stationId, name: 'Demo Station', role: 'station' };
        currentRole = 'station';
        localStorage.setItem('battery_swap_user', JSON.stringify(currentStation));
        localStorage.setItem('battery_swap_role', currentRole);
        localStorage.setItem('battery_swap_station', JSON.stringify(currentStation));
        showToast('Demo mode: Login successful!', 'success');
        switchPage('station-dashboard');
        showDashboard('station');
    }
}

async function handleStationRegister(e) {
    e.preventDefault();
    
    const stationId = document.getElementById('station-reg-id').value.trim();
    const name = document.getElementById('station-reg-name').value.trim();
    const email = document.getElementById('station-reg-email').value.trim();
    const password = document.getElementById('station-reg-password').value;
    const address = document.getElementById('station-reg-address').value.trim();
    const lat = parseFloat(document.getElementById('station-reg-lat').value) || -1.9706;
    const lng = parseFloat(document.getElementById('station-reg-lng').value) || 30.1044;

    if (!stationId || !name || !email || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }

    try {
        const response = await fetch('/api/station/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ stationId, name, email, password, address, lat, lng })
        });

        const data = await response.json();
        
        if (response.ok) {
            showToast('Station registered successfully! Please login.', 'success');
            switchPage('station-login-page');
        } else {
            showToast(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showToast('Demo mode: Station registered!', 'success');
        switchPage('station-login-page');
    }
}

async function handleAdminLogin(e) {
    e.preventDefault();
    
    const adminId = document.getElementById('admin-login-id').value.trim();
    const password = document.getElementById('admin-login-password').value;

    if (!adminId || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }

    try {
        const response = await fetch('/api/login-admin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: adminId, password })
        });

        const data = await response.json();
        
        if (response.ok && data.success) {
            currentUser = data.user || data.admin;
            currentRole = 'admin';
            localStorage.setItem('battery_swap_user', JSON.stringify(currentUser));
            localStorage.setItem('battery_swap_role', 'admin');
            showToast('Admin login successful!', 'success');
            switchPage('admin-dashboard');
            showDashboard('admin');
        } else {
            showToast(data.message || 'Invalid admin credentials', 'error');
        }
    } catch (error) {
        console.error('Admin login error:', error);
        // Fallback demo credentials
        if (adminId === 'mugishaaimekevin' && password === 'eeettt123') {
            currentUser = { id: 'admin', name: 'Admin', role: 'admin' };
            currentRole = 'admin';
            localStorage.setItem('battery_swap_user', JSON.stringify(currentUser));
            localStorage.setItem('battery_swap_role', currentRole);
            showToast('Admin login successful!', 'success');
            switchPage('admin-dashboard');
            showDashboard('admin');
        } else {
            showToast('Invalid admin credentials', 'error');
        }
    }
}

function handleLogout() {
    currentUser = null;
    currentRole = null;
    currentStation = null;
    currentReservation = null;
    localStorage.removeItem('battery_swap_user');
    localStorage.removeItem('battery_swap_role');
    localStorage.removeItem('battery_swap_station');
    
    // Hide dashboards
    document.getElementById('rider-dashboard').style.display = 'none';
    document.getElementById('station-dashboard').style.display = 'none';
    document.getElementById('admin-dashboard').style.display = 'none';
    document.getElementById('mobile-bottom-nav').style.display = 'none';
    
    // Stop reservation timer
    if (reservationTimer) {
        clearInterval(reservationTimer);
        reservationTimer = null;
    }
    
    // Close widgets
    document.getElementById('ai-panel').classList.remove('active');
    document.getElementById('chat-panel').classList.remove('active');
    document.getElementById('reservation-timer').classList.remove('active');
    
    // Update navigation for guest view
    updateNavVisibility();
    
    showToast('Logged out successfully', 'success');
    switchPage('landing-page');
}

function checkExistingSession() {
    const savedUser = localStorage.getItem('battery_swap_user');
    const savedRole = localStorage.getItem('battery_swap_role');
    
    if (savedUser && savedRole) {
        currentUser = JSON.parse(savedUser);
        currentRole = savedRole;
        
        if (currentRole === 'station') {
            currentStation = JSON.parse(localStorage.getItem('battery_swap_station'));
            showDashboard('station');
        } else {
            showDashboard(currentRole);
        }
        
        // Update nav visibility
        updateNavVisibility();
    }
}

// ==================== UI UPDATES ====================
function updateRiderUI() {
    if (currentUser) {
        document.getElementById('rider-name').textContent = currentUser.name || 'Rider';
        document.getElementById('rider-phone').textContent = currentUser.phone || '';
        document.getElementById('rider-avatar').textContent = (currentUser.name || 'R').charAt(0).toUpperCase();
    }
}

function updateStationUI() {
    if (currentStation) {
        document.getElementById('station-name').textContent = currentStation.name || 'Station';
        document.getElementById('station-id').textContent = currentStation.id || '';
        document.getElementById('station-avatar').textContent = (currentStation.name || 'S').charAt(0).toUpperCase();
        
        // Update stats
        loadStationStats();
    }
}

// ==================== DATA LOADING ====================
async function loadStations() {
    try {
        const response = await fetch('/api/stations');
        if (response.ok) {
            stations = await response.json();
        } else {
            // Demo stations
            stations = getDemoStations();
        }
    } catch (error) {
        console.log('Using demo stations');
        stations = getDemoStations();
    }
    renderStationsList();
}

async function loadBatteries() {
    try {
        const response = await fetch('/api/batteries');
        if (response.ok) {
            batteries = await response.json();
        } else {
            batteries = getDemoBatteries();
        }
    } catch (error) {
        batteries = getDemoBatteries();
    }
}

async function loadSwapHistory() {
    const historyList = document.getElementById('swap-history-list');
    if (!historyList) return;
    
    // Demo swap history
    const swaps = [
        { id: 1, station: 'Kigali Central', date: '2024-01-15', time: '14:30', status: 'completed' },
        { id: 2, station: 'Remera Station', date: '2024-01-14', time: '09:15', status: 'completed' },
        { id: 3, station: 'Kicukiro Hub', date: '2024-01-13', time: '18:45', status: 'completed' }
    ];
    
    historyList.innerHTML = swaps.map(swap => `
        <div class="swap-item">
            <div class="swap-item-info">
                <h4>${swap.station}</h4>
                <p>${swap.date} at ${swap.time}</p>
            </div>
            <span class="swap-item-status ${swap.status}">
                <i class="fas fa-check"></i> Completed
            </span>
        </div>
    `).join('');
}

async function loadStationStats() {
    // Demo stats
    document.getElementById('station-available').textContent = '8';
    document.getElementById('station-charging').textContent = '4';
    document.getElementById('station-swaps').textContent = '12';
    document.getElementById('station-reservations').textContent = '3';
    
    renderStationReservations();
    renderBatteryList();
}

async function loadStationRequests() {
    // Demo requests
    renderStationReservations();
    renderBatteryList();
}

async function loadAdminStats() {
    document.getElementById('admin-total-stations').textContent = stations.length || '12';
    document.getElementById('admin-total-riders').textContent = '1,234';
    document.getElementById('admin-total-swaps').textContent = '5,678';
    document.getElementById('admin-active-batteries').textContent = '89';
    
    renderRecentSwaps();
    renderActiveStations();
    renderAllRiders();
    renderAllStationsAdmin();
    
    // Setup admin station form
    const adminStationForm = document.getElementById('admin-add-station-form');
    if (adminStationForm) {
        adminStationForm.addEventListener('submit', handleAdminAddStation);
    }
}

// Render all riders for admin
function renderAllRiders() {
    const listContainer = document.getElementById('all-riders-list');
    
    // Demo riders data
    const riders = [
        { name: 'John Doe', phone: '+250 788 000 111', motoId: 'RAB 123D', email: 'john@example.com' },
        { name: 'Sarah Smith', phone: '+250 788 000 222', motoId: 'RAB 456E', email: 'sarah@example.com' },
        { name: 'Mike Johnson', phone: '+250 788 000 333', motoId: 'RAB 789F', email: 'mike@example.com' }
    ];
    
    listContainer.innerHTML = riders.map(rider => `
        <div style="padding: 15px; background: var(--energy-light); border-radius: 10px; margin-bottom: 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <div style="color: white; font-weight: 600;">${rider.name}</div>
                    <div style="color: #aaa; font-size: 12px;">
                        <i class="fas fa-phone"></i> ${rider.phone} | 
                        <i class="fas fa-motorcycle"></i> ${rider.motoId}
                    </div>
                    <div style="color: #aaa; font-size: 12px;">
                        <i class="fas fa-envelope"></i> ${rider.email}
                    </div>
                </div>
                <span style="padding: 5px 10px; background: rgba(0,200,83,0.2); color: var(--energy-green); border-radius: 10px; font-size: 12px;">
                    Active
                </span>
            </div>
        </div>
    `).join('');
}

// Render all stations for admin
function renderAllStationsAdmin() {
    const listContainer = document.getElementById('all-stations-admin-list');
    
    listContainer.innerHTML = stations.map(station => `
        <div style="padding: 15px; background: var(--energy-light); border-radius: 10px; margin-bottom: 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                    <div style="color: white; font-weight: 600;">${station.name}</div>
                    <div style="color: #aaa; font-size: 12px;">
                        <i class="fas fa-id-badge"></i> ${station.id} | 
                        <i class="fas fa-battery-full"></i> ${station.availableBatteries || 0} batteries
                    </div>
                    <div style="color: #aaa; font-size: 12px;">
                        <i class="fas fa-map-marker"></i> ${station.lat}, ${station.lng}
                    </div>
                </div>
                <span class="station-status ${station.status}">
                    ${station.status}
                </span>
            </div>
        </div>
    `).join('');
}

async function handleAdminAddStation(e) {
    e.preventDefault();
    
    // Check if admin
    if (currentRole !== 'admin') {
        showToast('Only admin can add stations', 'error');
        return;
    }
    
    const stationId = document.getElementById('admin-station-id').value.trim();
    const name = document.getElementById('admin-station-name').value.trim();
    const username = document.getElementById('admin-station-user').value.trim();
    const password = document.getElementById('admin-station-pass').value.trim();
    const lat = parseFloat(document.getElementById('admin-station-lat').value);
    const lng = parseFloat(document.getElementById('admin-station-lng').value);
    
    if (!stationId || !name || !username || !password || isNaN(lat) || isNaN(lng)) {
        showToast('Please fill all fields correctly', 'error');
        return;
    }
    
    // Add station
    const newStation = {
        id: stationId,
        name: name,
        username: username,
        password: password,
        lat: lat,
        lng: lng,
        availableBatteries: 0,
        status: 'open'
    };
    
    stations.push(newStation);
    
    // Clear form
    document.getElementById('admin-station-id').value = '';
    document.getElementById('admin-station-name').value = '';
    document.getElementById('admin-station-user').value = '';
    document.getElementById('admin-station-pass').value = '';
    document.getElementById('admin-station-lat').value = '';
    document.getElementById('admin-station-lng').value = '';
    
    showToast(`Station ${name} added with credentials!`, 'success');
    loadAdminStats();
    
    // Refresh admin map
    if (adminMap) {
        adminMap.remove();
        adminMap = null;
    }
    setTimeout(() => initAdminMap(), 500);
}

// Admin map variable
let adminMap = null;

function initAdminMap() {
    const mapContainer = document.getElementById('admin-map');
    if (!mapContainer) return;
    
    // Default to Kigali, Rwanda
    adminMap = L.map('admin-map').setView([-1.9706, 30.1044], 12);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(adminMap);
    
    // Add station markers
    stations.forEach(station => {
        const marker = L.marker([station.lat, station.lng]).addTo(adminMap);
        marker.bindPopup(`
            <div style="padding: 10px;">
                <strong>${station.name}</strong><br>
                <span style="color: green;">${station.availableBatteries || 0} batteries</span>
            </div>
        `);
    });
}

// ==================== RENDERING ====================
function renderStationsList(filteredStations = null) {
    const listContainer = document.getElementById('stations-list');
    if (!listContainer) return;
    
    const stationsToRender = filteredStations || stations;
    
    if (stationsToRender.length === 0) {
        listContainer.innerHTML = '<p style="color: #aaa; text-align: center;">No stations found</p>';
        return;
    }
    
    listContainer.innerHTML = stationsToRender.map(station => {
        const distance = calculateDistance(userLocation, { lat: station.lat, lng: station.lng });
        const availableBatteries = station.availableBatteries || 0;
        const batteryStatus = availableBatteries > 0 ? 
            `<span style="color: var(--energy-green);">${availableBatteries} available</span>` : 
            `<span style="color: var(--accent-red);">No batteries</span>`;
        
        return `
            <div class="station-card">
                <div class="station-card-header">
                    <div class="station-name">${station.name}</div>
                    <span class="station-status ${station.status === 'open' ? 'open' : 'closed'}">
                        ${station.status === 'open' ? 'Open' : 'Closed'}
                    </span>
                </div>
                <div class="station-info">
                    <div class="station-info-item">
                        <i class="fas fa-location-arrow"></i>
                        ${distance.toFixed(1)} km
                    </div>
                    <div class="station-info-item">
                        <i class="fas fa-battery-full"></i>
                        ${batteryStatus}
                    </div>
                </div>
                <div style="display: flex; gap: 8px; margin-top: 10px;">
                    <button onclick="viewLiveBatteries('${station.id}', '${station.name}')" style="flex: 1; padding: 10px; background: linear-gradient(135deg, #f44336, #d32f2f); color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 13px;">
                        <i class="fas fa-eye"></i> View Live Batteries
                    </button>
                    <button onclick="requestBattery('${station.id}')" style="flex: 1; padding: 12px; background: linear-gradient(135deg, var(--energy-green), #00e676); color: var(--energy-black); border: none; border-radius: 8px; font-weight: 600; cursor: pointer;">
                        <i class="fas fa-bolt"></i> Request
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function searchStations() {
    const searchTerm = document.getElementById('station-search').value.toLowerCase().trim();
    
    if (!searchTerm) {
        renderStationsList();
        return;
    }
    
    const filteredStations = stations.filter(station => {
        const nameMatch = station.name.toLowerCase().includes(searchTerm);
        const idMatch = station.id.toLowerCase().includes(searchTerm);
        const hasBatteries = (station.availableBatteries || 0) > 0;
        
        // Show all stations when searching, but highlight ones with batteries
        return nameMatch || idMatch;
    });
    
    renderStationsList(filteredStations);
}

function refreshStations() {
    // Reload stations from server/database
    loadStations();
    showToast('Refreshing stations...', 'info');
    setTimeout(() => {
        showToast('Stations updated with latest battery info!', 'success');
    }, 500);
}

// View live batteries for a station
function viewLiveBatteries(stationId, stationName) {
    // Create modal if not exists
    let modal = document.getElementById('live-batteries-modal');
    if (!modal) {
        const modalHtml = `
        <div id="live-batteries-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 2000; overflow-y: auto; padding: 10px;">
            <div style="background: var(--energy-dark); max-width: 500px; margin: 30px auto; border-radius: 20px; padding: 20px; max-height: 85vh; overflow-y: auto;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin: 0;"><i class="fas fa-battery-full"></i> Live Batteries</h3>
                    <button onclick="closeLiveBatteriesModal()" style="background: none; border: none; color: white; font-size: 24px; cursor: pointer;">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div id="station-name-display" style="color: var(--energy-green); margin-bottom: 15px; font-size: 18px; font-weight: 600;"></div>
                
                <!-- Arrival Time Selector -->
                <div style="background: var(--energy-light); padding: 15px; border-radius: 10px; margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 8px; color: #aaa; font-size: 13px;">
                        <i class="fas fa-clock"></i> When will you arrive? (Select time)
                    </label>
                    <input type="time" id="arrival-time-picker" value="" style="width: 100%; padding: 10px; border: 1px solid #333; border-radius: 8px; background: var(--energy-dark); color: white; font-size: 16px;" onchange="filterBatteriesByTime()">
                    <p style="color: #888; font-size: 12px; margin-top: 8px;">Batteries available at your arrival time will be highlighted</p>
                </div>
                
                <div id="current-time-display" style="color: #aaa; margin-bottom: 15px; font-size: 14px;"></div>
                <div id="live-batteries-list" style="max-height: 400px; overflow-y: auto;"></div>
            </div>
        </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        modal = document.getElementById('live-batteries-modal');
    }
    
    // Show modal
    modal.style.display = 'block';
    document.getElementById('station-name-display').textContent = stationName;
    
    // Set default arrival time to current time + 30 minutes
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30);
    const timeString = now.toTimeString().slice(0, 5);
    document.getElementById('arrival-time-picker').value = timeString;
    
    document.getElementById('live-batteries-list').innerHTML = '<div style="text-align: center; padding: 20px;"><i class="fas fa-spinner fa-spin"></i> Loading batteries...</div>';
    
    // Store current station info
    window.currentStationForBatteries = { id: stationId, name: stationName };
    
    // Fetch live batteries from API
    fetch(`/api/stations/${stationId}/live-batteries`)
        .then(res => res.json())
        .then(data => {
            // Store batteries for filtering
            window.stationBatteriesData = data.batteries || [];
            
            // Apply the arrival time filter
            filterBatteriesByTime();
        })
        .catch(err => {
            document.getElementById('live-batteries-list').innerHTML = `
                <div style="text-align: center; padding: 20px; color: #ff4444;">
                    <p>Error loading batteries. Please try again.</p>
                </div>
            `;
            console.error('Error fetching live batteries:', err);
        });
}

function closeLiveBatteriesModal() {
    const modal = document.getElementById('live-batteries-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

// Filter batteries by selected arrival time
function filterBatteriesByTime() {
    const arrivalTime = document.getElementById('arrival-time-picker').value;
    const batteries = window.stationBatteriesData || [];
    
    if (!arrivalTime || batteries.length === 0) {
        document.getElementById('live-batteries-list').innerHTML = `
            <div style="text-align: center; padding: 30px; color: #aaa;">
                <i class="fas fa-battery-empty" style="font-size: 40px; margin-bottom: 10px;"></i>
                <p>No batteries available.</p>
            </div>
        `;
        return;
    }
    
    const { id: stationId, name: stationName } = window.currentStationForBatteries || {};
    
    if (batteries.length > 0) {
        const batteriesHtml = batteries.map(battery => {
            const saleStart = battery.saleStartTime || '00:00';
            const saleEnd = battery.saleEndTime || '23:59';
            
            // Check if battery is available at arrival time
            const isAvailableAtArrival = arrivalTime >= saleStart && arrivalTime <= saleEnd;
            
            const bgColor = isAvailableAtArrival ? 'var(--energy-light)' : 'rgba(244, 67, 54, 0.2)';
            const borderColor = isAvailableAtArrival ? 'var(--energy-green)' : '#f44336';
            const statusText = isAvailableAtArrival ? 'Available at arrival' : 'Not available at this time';
            const statusColor = isAvailableAtArrival ? 'var(--energy-green)' : '#f44336';
            
            return `
                <div style="background: ${bgColor}; padding: 15px; border-radius: 10px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; border: 2px solid ${borderColor};">
                    <div>
                        <div style="font-weight: 600; font-size: 16px;">${battery.batteryId || battery.id}</div>
                        <div style="color: #aaa; font-size: 13px;">
                            <i class="fas fa-bolt"></i> ${battery.chargeLevel || 100}% 
                            <span style="margin-left: 10px;"><i class="fas fa-clock"></i> ${saleStart} - ${saleEnd}</span>
                        </div>
                        ${battery.price > 0 ? `<div style="color: var(--energy-green); font-weight: 600; margin-top: 5px;">RWF ${battery.price.toLocaleString()}</div>` : ''}
                        <div style="color: ${statusColor}; font-size: 12px; margin-top: 5px;">
                            <i class="fas fa-${isAvailableAtArrival ? 'check-circle' : 'times-circle'}"></i> ${statusText}
                        </div>
                    </div>
                    ${isAvailableAtArrival ? `
                    <button onclick="purchaseBattery('${battery.id || battery.batteryId}', '${stationId}', '${stationName}', ${battery.price || 0})" style="padding: 10px 20px; background: var(--energy-green); color: var(--energy-black); border: none; border-radius: 20px; font-weight: 600; cursor: pointer;">
                        <i class="fas fa-shopping-cart"></i> Buy Now
                    </button>
                    ` : `
                    <button disabled style="padding: 10px 20px; background: #555; color: #888; border: none; border-radius: 20px; font-weight: 600; cursor: not-allowed;">
                        <i class="fas fa-clock"></i> Later
                    </button>
                    `}
                </div>
            `;
        }).join('');
        
        document.getElementById('live-batteries-list').innerHTML = batteriesHtml;
        document.getElementById('current-time-display').textContent = `Arrival time: ${arrivalTime} | Total batteries: ${batteries.length}`;
    }
}

// Purchase battery with payment options
function purchaseBattery(batteryId, stationId, stationName, price) {
    // Close live batteries modal
    closeLiveBatteriesModal();
    
    // Create payment modal
    let paymentModal = document.getElementById('payment-modal');
    if (!paymentModal) {
        const paymentHtml = `
        <div id="payment-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 2000; padding: 10px;">
            <div style="background: var(--energy-dark); max-width: 400px; margin: 30px auto; border-radius: 20px; padding: 25px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h3 style="margin: 0;"><i class="fas fa-credit-card"></i> Payment</h3>
                    <button onclick="closePaymentModal()" style="background: none; border: none; color: white; font-size: 24px; cursor: pointer;">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div id="payment-details" style="margin-bottom: 20px;"></div>
                
                <div style="margin-bottom: 20px;">
                    <label style="display: block; margin-bottom: 10px; color: #aaa;">Select Payment Method:</label>
                    
                    <div onclick="selectPaymentMethod('momo')" id="payment-momo" style="background: var(--energy-light); padding: 15px; border-radius: 10px; margin-bottom: 10px; cursor: pointer; border: 2px solid transparent; display: flex; align-items: center; gap: 15px;">
                        <div style="width: 40px; height: 40px; background: #FF6F00; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                            <i class="fas fa-mobile-alt" style="color: white;"></i>
                        </div>
                        <div>
                            <div style="font-weight: 600;">MTN MoMo Pay</div>
                            <div style="color: #aaa; font-size: 12px;">Pay using MTN Mobile Money</div>
                        </div>
                    </div>
                    
                    <div onclick="selectPaymentMethod('airtel')" id="payment-airtel" style="background: var(--energy-light); padding: 15px; border-radius: 10px; margin-bottom: 10px; cursor: pointer; border: 2px solid transparent; display: flex; align-items: center; gap: 15px;">
                        <div style="width: 40px; height: 40px; background: #E53935; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                            <i class="fas fa-mobile-alt" style="color: white;"></i>
                        </div>
                        <div>
                            <div style="font-weight: 600;">Airtel Money</div>
                            <div style="color: #aaa; font-size: 12px;">Pay using Airtel Mobile Money</div>
                        </div>
                    </div>
                    
                    <div onclick="selectPaymentMethod('pay_arrived')" id="payment-arrived" style="background: var(--energy-light); padding: 15px; border-radius: 10px; margin-bottom: 10px; cursor: pointer; border: 2px solid transparent; display: flex; align-items: center; gap: 15px;">
                        <div style="width: 40px; height: 40px; background: var(--energy-green); border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                            <i class="fas fa-wallet" style="color: white;"></i>
                        </div>
                        <div>
                            <div style="font-weight: 600;">Pay When Arrived</div>
                            <div style="color: #aaa; font-size: 12px;">Pay at station when you arrive</div>
                        </div>
                    </div>
                </div>
                
                <div id="phone-input-section" style="display: none; margin-bottom: 15px;">
                    <label style="display: block; margin-bottom: 5px; color: #aaa;">Phone Number</label>
                    <input type="tel" id="payment-phone" placeholder="+250 788 123 456" style="width: 100%; padding: 12px; border: 1px solid #333; border-radius: 8px; background: var(--energy-light); color: white;">
                </div>
                
                <button onclick="processPayment()" id="pay-button" style="width: 100%; padding: 15px; background: var(--energy-green); color: var(--energy-black); border: none; border-radius: 10px; font-weight: 600; cursor: pointer; font-size: 16px;">
                    <i class="fas fa-lock"></i> Pay Now
                </button>
            </div>
        </div>
        `;
        document.body.insertAdjacentHTML('beforeend', paymentHtml);
        paymentModal = document.getElementById('payment-modal');
    }
    
    // Store payment details
    window.currentPayment = {
        batteryId: batteryId,
        stationId: stationId,
        stationName: stationName,
        price: price,
        method: null
    };
    
    // Show modal with details
    paymentModal.style.display = 'block';
    document.getElementById('payment-details').innerHTML = `
        <div style="background: var(--energy-light); padding: 15px; border-radius: 10px; margin-bottom: 15px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span style="color: #aaa;">Station:</span>
                <span style="font-weight: 600;">${stationName}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span style="color: #aaa;">Battery:</span>
                <span style="font-weight: 600;">${batteryId}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
                <span style="color: #aaa;">Total:</span>
                <span style="font-weight: 600; color: var(--energy-green); font-size: 20px;">RWF ${price.toLocaleString()}</span>
            </div>
        </div>
    `;
    
    // Reset payment method selection
    document.querySelectorAll('#payment-modal > div > div:nth-child(3) > div').forEach(el => {
        el.style.borderColor = 'transparent';
    });
    document.getElementById('phone-input-section').style.display = 'none';
    document.getElementById('pay-button').textContent = 'Select a Payment Method';
    document.getElementById('pay-button').disabled = true;
    document.getElementById('pay-button').style.opacity = '0.5';
}

function selectPaymentMethod(method) {
    window.currentPayment.method = method;
    
    // Update UI
    document.querySelectorAll('#payment-modal > div > div:nth-child(3) > div').forEach(el => {
        el.style.borderColor = 'transparent';
    });
    
    const methodEl = method === 'momo' ? 'payment-momo' : method === 'airtel' ? 'payment-airtel' : 'payment-arrived';
    document.getElementById(methodEl).style.borderColor = 'var(--energy-green)';
    
    // Show/hide phone input
    const phoneSection = document.getElementById('phone-input-section');
    const payButton = document.getElementById('pay-button');
    
    if (method === 'pay_arrived') {
        phoneSection.style.display = 'none';
        payButton.textContent = 'Reserve Battery - Pay When Arrived';
        payButton.disabled = false;
        payButton.style.opacity = '1';
    } else {
        phoneSection.style.display = 'block';
        payButton.textContent = 'Pay Now';
        payButton.disabled = false;
        payButton.style.opacity = '1';
    }
}

function closePaymentModal() {
    const modal = document.getElementById('payment-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function processPayment() {
    if (!window.currentPayment || !window.currentPayment.method) {
        showToast('Please select a payment method', 'error');
        return;
    }
    
    const { batteryId, stationId, price, method } = window.currentPayment;
    const phone = document.getElementById('payment-phone').value;
    
    // Get current user
    const user = JSON.parse(localStorage.getItem('battery_swap_user') || '{}');
    const riderId = user.id || 'rider-' + Date.now();
    
    // Process payment via API
    fetch('/api/payment/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            riderId: riderId,
            stationId: stationId,
            batteryId: batteryId,
            paymentMethod: method,
            amount: price,
            phoneNumber: phone
        })
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            closePaymentModal();
            showToast(data.message, 'success');
            
            // Open reservation for pay_arrived
            if (method === 'pay_arrived') {
                openReservationModal();
                startReservation(stationId);
            }
        } else {
            showToast(data.message || 'Payment failed', 'error');
        }
    })
    .catch(err => {
        console.error('Payment error:', err);
        // For demo, simulate successful payment
        closePaymentModal();
        showToast('Payment processed! (Demo Mode)', 'success');
        openReservationModal();
        startReservation(stationId);
    });
}

let showAvailableOnly = false;

function filterAvailableOnly() {
    showAvailableOnly = !showAvailableOnly;
    const filterBtn = document.getElementById('filter-btn');
    
    if (showAvailableOnly) {
        filterBtn.style.color = 'var(--energy-green)';
        filterBtn.style.borderColor = 'var(--energy-green)';
        
        const filteredStations = stations.filter(station => (station.availableBatteries || 0) > 0);
        renderStationsList(filteredStations);
        showToast('Showing stations with available batteries', 'info');
    } else {
        filterBtn.style.color = '#aaa';
        filterBtn.style.borderColor = '#444';
        
        renderStationsList();
        showToast('Showing all stations', 'info');
    }
}

// View live battery map from landing page - requires login
function viewBatteryMap() {
    // Check if user is logged in
    const savedUser = localStorage.getItem('battery_swap_user');
    const savedRole = localStorage.getItem('battery_swap_role');
    
    if (!savedUser || !savedRole) {
        showToast('Please login to view battery stations', 'error');
        switchPage('rider-login-page');
        return;
    }
    
    // User is logged in, show map
    currentUser = JSON.parse(savedUser);
    currentRole = savedRole;
    
    switchPage('rider-dashboard');
    showDashboard('rider');
    showToast('Viewing live battery stations', 'success');
}

// Search stations from homepage - requires login
function searchStationsFromHome() {
    const savedUser = localStorage.getItem('battery_swap_user');
    const savedRole = localStorage.getItem('battery_swap_role');
    
    if (!savedUser || !savedRole) {
        showToast('Please login to find stations', 'error');
        switchPage('rider-login-page');
        return;
    }
    
    currentUser = JSON.parse(savedUser);
    currentRole = savedRole;
    
    switchPage('rider-dashboard');
    showDashboard('rider');
    // Auto switch to list view
    setTimeout(() => toggleSearchMode('list'), 500);
    showToast('Search for stations', 'success');
}

// Toggle between map and list view
let searchMode = 'map';
function toggleSearchMode(mode) {
    searchMode = mode;
    
    const mapContainer = document.getElementById('rider-map');
    const stationsList = document.getElementById('stations-list');
    const btnMap = document.getElementById('btn-map-mode');
    const btnList = document.getElementById('btn-list-mode');
    
    if (mode === 'map') {
        // Show map, hide list
        if (mapContainer) mapContainer.style.display = 'block';
        if (stationsList) stationsList.style.display = 'block';
        
        btnMap.style.background = 'var(--energy-green)';
        btnMap.style.color = 'var(--energy-black)';
        btnList.style.background = 'var(--energy-dark)';
        btnList.style.color = '#aaa';
        
        // Initialize map if not already
        if (!map) {
            initRiderMap();
        }
    } else {
        // Show list, hide map
        if (mapContainer) mapContainer.style.display = 'none';
        if (stationsList) stationsList.style.display = 'block';
        
        btnList.style.background = 'var(--energy-green)';
        btnList.style.color = 'var(--energy-black)';
        btnMap.style.background = 'var(--energy-dark)';
        btnMap.style.color = '#aaa';
    }
}

// Profile picture preview
function previewProfilePic(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('profile-pic-preview');
            preview.src = e.target.result;
            preview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

function renderStationReservations() {
    const listContainer = document.getElementById('reservations-list');
    if (!listContainer) return;
    
    // Demo reservations
    const reservations = [
        { id: 'SP-4589', rider: 'John Doe', phone: '+250 788 000 111', time: '10:30', status: 'pending' },
        { id: 'SP-4590', rider: 'Jane Smith', phone: '+250 788 000 222', time: '10:45', status: 'pending' },
        { id: 'SP-4591', rider: 'Mike Johnson', phone: '+250 788 000 333', time: '11:00', status: 'confirmed' }
    ];
    
    listContainer.innerHTML = reservations.map(res => `
        <div class="station-card">
            <div class="station-card-header">
                <div class="station-name">${res.rider}</div>
                <span class="station-status ${res.status === 'confirmed' ? 'open' : 'closed'}">
                    ${res.status === 'confirmed' ? 'Confirmed' : 'Pending'}
                </span>
            </div>
            <div class="station-info">
                <div class="station-info-item">
                    <i class="fas fa-tag"></i>
                    ${res.id}
                </div>
                <div class="station-info-item">
                    <i class="fas fa-clock"></i>
                    ${res.time}
                </div>
            </div>
            ${res.status === 'pending' ? `
                <button onclick="approveReservation('${res.id}')" style="width: 100%; padding: 12px; background: var(--energy-green); color: var(--energy-black); border: none; border-radius: 8px; font-weight: 600; cursor: pointer; margin-bottom: 10px;">
                    <i class="fas fa-check"></i> Approve
                </button>
            ` : `
                <button onclick="confirmSwap('${res.id}')" style="width: 100%; padding: 12px; background: #2196F3; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;">
                    <i class="fas fa-exchange-alt"></i> Confirm Swap
                </button>
            `}
        </div>
    `).join('');
}

function renderBatteryList() {
    const listContainer = document.getElementById('battery-list');
    if (!listContainer) return;
    
    // Demo batteries
    const bats = [
        { id: 'BAT-001', status: 'available', level: 100 },
        { id: 'BAT-002', status: 'available', level: 95 },
        { id: 'BAT-003', status: 'charging', level: 45 },
        { id: 'BAT-004', status: 'charging', level: 60 },
        { id: 'BAT-005', status: 'in-use', level: 20 }
    ];
    
    listContainer.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Battery ID</th>
                    <th>Status</th>
                    <th>Level</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                ${bats.map(bat => `
                    <tr>
                        <td>${bat.id}</td>
                        <td>
                            <span class="station-status ${bat.status === 'available' ? 'open' : bat.status === 'charging' ? '' : 'closed'}">
                                ${bat.status}
                            </span>
                        </td>
                        <td>
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <div style="width: 50px; height: 8px; background: #333; border-radius: 4px;">
                                    <div style="width: ${bat.level}%; height: 100%; background: ${bat.level > 50 ? 'var(--energy-green)' : bat.level > 20 ? '#FF9800' : '#F44336'}; border-radius: 4px;"></div>
                                </div>
                                ${bat.level}%
                            </div>
                        </td>
                        <td>
                            <button onclick="updateBatteryStatus('${bat.id}')" style="padding: 5px 10px; background: var(--energy-light); color: white; border: 1px solid #444; border-radius: 5px; cursor: pointer;">
                                Update
                            </button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

function renderRecentSwaps() {
    const listContainer = document.getElementById('recent-swaps-list');
    if (!listContainer) return;
    
    const swaps = [
        { rider: 'John Doe', station: 'Kigali Central', time: '5 mins ago' },
        { rider: 'Jane Smith', station: 'Remera Station', time: '15 mins ago' },
        { rider: 'Mike Johnson', station: 'Kicukiro Hub', time: '30 mins ago' }
    ];
    
    listContainer.innerHTML = swaps.map(swap => `
        <div style="display: flex; justify-content: space-between; padding: 15px; border-bottom: 1px solid #333;">
            <div>
                <div style="color: white;">${swap.rider}</div>
                <div style="color: #aaa; font-size: 12px;">${swap.station}</div>
            </div>
            <div style="color: #aaa; font-size: 12px;">${swap.time}</div>
        </div>
    `).join('');
}

function renderActiveStations() {
    const listContainer = document.getElementById('active-stations-list');
    if (!listContainer) return;
    
    const activeStations = stations.slice(0, 5).map(s => ({
        name: s.name,
        swaps: Math.floor(Math.random() * 50) + 10
    }));
    
    listContainer.innerHTML = activeStations.map(s => `
        <div style="display: flex; justify-content: space-between; padding: 15px; border-bottom: 1px solid #333;">
            <div style="color: white;">${s.name}</div>
            <div style="color: var(--energy-green); font-weight: bold;">${s.swaps} swaps</div>
        </div>
    `).join('');
}

// ==================== MAP FUNCTIONS ====================
function initRiderMap() {
    const mapContainer = document.getElementById('rider-map');
    if (!mapContainer) return;
    
    // Default to Kigali, Rwanda
    const defaultLocation = { lat: -1.9706, lng: 30.1044 };
    
    map = L.map('rider-map').setView([defaultLocation.lat, defaultLocation.lng], 13);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(map);
    
    // Add station markers
    stations.forEach(station => {
        const marker = L.marker([station.lat, station.lng]).addTo(map);
        marker.bindPopup(`
            <div style="padding: 10px;">
                <strong>${station.name}</strong><br>
                <span style="color: green;">${station.availableBatteries || 0} batteries available</span><br>
                <button onclick="requestBattery('${station.id}')" style="margin-top: 5px; padding: 5px 10px; background: #4CAF50; color: white; border: none; border-radius: 3px; cursor: pointer;">
                    Request
                </button>
            </div>
        `);
        markers.push(marker);
    });
    
    // Try to get user location
    getUserLocation();
}

function getUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                userLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                
                if (map) {
                    map.setView([userLocation.lat, userLocation.lng], 13);
                    
                    // Add user marker
                    const userIcon = L.divIcon({
                        html: '<div style="width: 20px; height: 20px; background: #2196F3; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 10px rgba(0,0,0,0.3);"></div>',
                        iconSize: [20, 20]
                    });
                    
                    L.marker([userLocation.lat, userLocation.lng], { icon: userIcon })
                        .addTo(map)
                        .bindPopup('Your location');
                }
                
                // Update station distances
                renderStationsList();
            },
            (error) => {
                console.log('Location error:', error.message);
            }
        );
    }
}

function calculateDistance(loc1, loc2) {
    if (!loc1 || !loc2) return 0;
    
    const R = 6371; // Earth's radius in km
    const dLat = (loc2.lat - loc1.lat) * Math.PI / 180;
    const dLng = (loc2.lng - loc1.lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(loc1.lat * Math.PI / 180) * Math.cos(loc2.lat * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// ==================== RESERVATION SYSTEM ====================
function openReservationModal() {
    document.getElementById('reservation-modal').classList.add('active');
    renderReservationStations();
}

function closeReservationModal() {
    document.getElementById('reservation-modal').classList.remove('active');
    document.getElementById('reservation-form-section').style.display = 'block';
    document.getElementById('reservation-confirmation-section').style.display = 'none';
}

function renderReservationStations() {
    const listContainer = document.getElementById('reservation-stations-list');
    if (!listContainer) return;
    
    listContainer.innerHTML = stations.map(station => `
        <div class="station-card" onclick="startReservation('${station.id}')" style="cursor: pointer;">
            <div class="station-card-header">
                <div class="station-name">${station.name}</div>
                <span class="station-status ${station.availableBatteries > 0 ? 'open' : 'closed'}">
                    ${station.availableBatteries > 0 ? `${station.availableBatteries} Available` : 'Full'}
                </span>
            </div>
            <div class="station-info">
                <div class="station-info-item">
                    <i class="fas fa-location-arrow"></i>
                    ${calculateDistance(userLocation, { lat: station.lat, lng: station.lng }).toFixed(1)} km
                </div>
                <div class="station-info-item">
                    <i class="fas fa-clock"></i>
                    Open 24/7
                </div>
            </div>
        </div>
    `).join('');
}

function startReservation(stationId) {
    // Generate reservation code
    const code = 'SP-' + Math.floor(1000 + Math.random() * 9000);
    
    currentReservation = {
        code: code,
        stationId: stationId,
        startTime: Date.now(),
        duration: 600 // 10 minutes in seconds
    };
    
    // Show confirmation
    document.getElementById('reservation-form-section').style.display = 'none';
    document.getElementById('reservation-confirmation-section').style.display = 'block';
    document.getElementById('reservation-code').textContent = code;
    
    // Start countdown
    startCountdown();
    
    // Show timer in header
    document.getElementById('reservation-timer').classList.add('active');
    
    showToast('Battery reserved! Please arrive within 10 minutes.', 'success');
}

function startCountdown() {
    let timeLeft = currentReservation.duration;
    
    reservationTimer = setInterval(() => {
        timeLeft--;
        
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        
        document.getElementById('timer-countdown').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        document.getElementById('countdown-timer').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        // AI notification
        if (timeLeft === 120) {
            showToast('Hurry! Your reservation expires in 2 minutes.', 'info');
        }
        
        if (timeLeft <= 0) {
            clearInterval(reservationTimer);
            cancelReservation();
            showToast('Reservation expired. Please request again.', 'error');
        }
    }, 1000);
}

function cancelReservation() {
    if (reservationTimer) {
        clearInterval(reservationTimer);
        reservationTimer = null;
    }
    
    currentReservation = null;
    document.getElementById('reservation-timer').classList.remove('active');
    closeReservationModal();
    showToast('Reservation cancelled', 'info');
}

function navigateToStation() {
    if (!currentReservation) return;
    
    const station = stations.find(s => s.id === currentReservation.stationId);
    if (!station) return;
    
    // Open Google Maps navigation
    const url = `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`;
    window.open(url, '_blank');
    
    showToast('Opening navigation...', 'info');
}

function requestBattery(stationId) {
    openReservationModal();
    startReservation(stationId);
}

// ==================== STATION ACTIONS ====================
function addNewBattery() {
    const batteryId = document.getElementById('new-battery-id').value.trim();
    const status = document.getElementById('new-battery-status').value;
    
    if (!batteryId) {
        showToast('Please enter a battery ID', 'error');
        return;
    }
    
    // Add to local batteries array
    const newBattery = {
        id: batteryId,
        stationId: currentStation?.id || 'ST-001',
        status: status,
        level: status === 'available' ? 100 : 0,
        addedAt: new Date().toISOString()
    };
    
    batteries.push(newBattery);
    
    // Update station available count
    if (stations.length > 0) {
        const stationIndex = stations.findIndex(s => s.id === currentStation?.id);
        if (stationIndex >= 0) {
            if (status === 'available') {
                stations[stationIndex].availableBatteries = (stations[stationIndex].availableBatteries || 0) + 1;
            }
        }
    }
    
    document.getElementById('new-battery-id').value = '';
    showToast(`Battery ${batteryId} added successfully!`, 'success');
    loadStationRequests();
    renderBatteryList();
}

function approveReservation(reservationId) {
    showToast(`Reservation ${reservationId} approved!`, 'success');
    loadStationRequests();
}

function confirmSwap(reservationId) {
    showToast(`Battery swap confirmed for ${reservationId}!`, 'success');
    loadStationRequests();
}

function updateBatteryStatus(batteryId) {
    showToast(`Battery ${batteryId} status updated`, 'success');
    loadStationRequests();
}

// ==================== AI ASSISTANT ====================
function toggleAIWidget() {
    const panel = document.getElementById('ai-panel');
    panel.classList.toggle('active');
    document.getElementById('chat-panel').classList.remove('active');
}

function handleAIKeyPress(event) {
    if (event.key === 'Enter') {
        sendAIMessage();
    }
}

function sendAIMessage() {
    const input = document.getElementById('ai-input');
    const message = input.value.trim();
    if (!message) return;
    
    // Add user message
    addAIMessage(message, 'user');
    input.value = '';
    
    // Simulate AI response
    setTimeout(() => {
        const response = getAIResponse(message);
        addAIMessage(response, 'bot');
    }, 500);
}

function addAIMessage(text, sender) {
    const container = document.getElementById('ai-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `ai-message ${sender}`;
    messageDiv.textContent = text;
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
}

function getAIResponse(message) {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('nearest') || lowerMessage.includes('closest') || lowerMessage.includes('find')) {
        if (stations.length > 0) {
            const nearest = stations[0];
            return `The nearest station is ${nearest.name} with ${nearest.availableBatteries || 0} batteries available. It's approximately ${calculateDistance(userLocation, { lat: nearest.lat, lng: nearest.lng }).toFixed(1)} km away.`;
        }
    }
    
    if (lowerMessage.includes('available') || lowerMessage.includes('battery')) {
        const availableStations = stations.filter(s => (s.availableBatteries || 0) > 0);
        if (availableStations.length > 0) {
            return `There are ${availableStations.length} stations with available batteries. Would you like me to show them?`;
        }
        return "Sorry, no stations have available batteries at the moment. Please try again later.";
    }
    
    if (lowerMessage.includes('low') || lowerMessage.includes('drain') || lowerMessage.includes('range')) {
        return "Your battery is at 75% which is still good. I recommend finding a station when it drops below 20% for a smooth swap experience.";
    }
    
    if (lowerMessage.includes('help')) {
        return "I can help you with:\n• Finding the nearest station\n• Checking battery availability\n• Navigation directions\n• Reservation status\n• General information\n\nHow can I assist you?";
    }
    
    if (lowerMessage.includes('reservation') || lowerMessage.includes('reserve')) {
        if (currentReservation) {
            return `You have an active reservation (${currentReservation.code}) at the station. You have ${document.getElementById('timer-countdown').textContent} remaining.`;
        }
        return "You don't have an active reservation. Would you like to request a battery?";
    }
    
    return "I'm here to help! You can ask me about:\n• Finding nearby stations\n• Battery availability\n• Navigation\n• Your reservation status\n\nWhat would you like to know?";
}

// ==================== CHAT SYSTEM ====================
function toggleChatWidget() {
    const panel = document.getElementById('chat-panel');
    panel.classList.toggle('active');
    document.getElementById('ai-panel').classList.remove('active');
    
    // Reset unread badge
    if (panel.classList.contains('active')) {
        unreadMessages = 0;
        document.getElementById('chat-badge').style.display = 'none';
    }
}

function handleChatKeyPress(event) {
    if (event.key === 'Enter') {
        sendChatMessage();
    }
}

function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    if (!message) return;
    
    // Add user message
    addChatMessage(message, 'sent');
    input.value = '';
    
    // Simulate response
    setTimeout(() => {
        const responses = [
            "Thank you for your message! We'll get back to you shortly.",
            "Your request has been noted. Our team will assist you soon.",
            "Thanks for reaching out! How can we help you today?",
            "We received your message. One of our operators will be with you shortly."
        ];
        const randomResponse = responses[Math.floor(Math.random() * responses.length)];
        addChatMessage(randomResponse, 'received');
    }, 1000);
}

function addChatMessage(text, sender) {
    const container = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${sender}`;
    messageDiv.textContent = text;
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
}

// ==================== MOBILE NAV ====================
function setupMobileNav() {
    const nav = document.getElementById('mobile-bottom-nav');
    if (window.innerWidth <= 768) {
        nav.style.display = 'flex';
    }
}

function mobileNavClick(tab) {
    const items = document.querySelectorAll('.mobile-nav-item');
    items.forEach(item => item.classList.remove('active'));
    
    event.target.closest('.mobile-nav-item').classList.add('active');
    
    if (currentRole === 'rider') {
        switchView(`rider-${tab}-view`);
    }
}

// ==================== TOAST NOTIFICATIONS ====================
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// ==================== DEMO DATA ====================
function getDemoStations() {
    return [
        { id: 'ST-001', name: 'Kigali Central Station', lat: -1.9536, lng: 30.0606, availableBatteries: 8, status: 'open' },
        { id: 'ST-002', name: 'Remera Station', lat: -1.9385, lng: 30.0594, availableBatteries: 5, status: 'open' },
        { id: 'ST-003', name: 'Kicukiro Hub', lat: -1.9167, lng: 30.1333, availableBatteries: 12, status: 'open' },
        { id: 'ST-004', name: 'Nyamirambo Energy', lat: -1.9519, lng: 30.0417, availableBatters: 3, status: 'open' },
        { id: 'ST-005', name: 'Kanombe Station', lat: -1.9917, lng: 30.0500, availableBatteries: 7, status: 'closed' }
    ];
}

function getDemoBatteries() {
    return [
        { id: 'BAT-001', stationId: 'ST-001', status: 'available', level: 100 },
        { id: 'BAT-002', stationId: 'ST-001', status: 'available', level: 95 },
        { id: 'BAT-003', stationId: 'ST-001', status: 'charging', level: 45 }
    ];
}

// Find nearby riders
function findNearbyRiders() {
    const listContainer = document.getElementById('nearby-riders-list');
    
    // Demo nearby riders
    const nearbyRiders = [
        { name: 'John D.', distance: '0.5 km', status: 'Active' },
        { name: 'Sarah M.', distance: '1.2 km', status: 'Active' },
        { name: 'Mike R.', distance: '2.0 km', status: 'Idle' }
    ];
    
    listContainer.innerHTML = nearbyRiders.map(rider => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: var(--energy-light); border-radius: 8px; margin-bottom: 8px;">
            <div>
                <div style="color: white; font-weight: 600;">${rider.name}</div>
                <div style="color: #aaa; font-size: 12px;">${rider.distance} away</div>
            </div>
            <span style="padding: 4px 10px; background: ${rider.status === 'Active' ? 'rgba(0,200,83,0.2)' : 'rgba(255,152,0,0.2)'}; color: ${rider.status === 'Active' ? 'var(--energy-green)' : '#FF9800'}; border-radius: 10px; font-size: 12px;">
                ${rider.status}
            </span>
        </div>
    `).join('');
    
    showToast('Found 3 riders nearby', 'success');
}

// Toggle profile edit form
function toggleProfileEdit() {
    const form = document.getElementById('edit-profile-form');
    const currentMotoId = currentUser?.motoId || '';
    const currentPhone = currentUser?.phone || '';
    
    if (form.style.display === 'none') {
        // Show form with current values
        document.getElementById('edit-moto-id').value = currentMotoId;
        document.getElementById('edit-phone').value = currentPhone;
        form.style.display = 'block';
    } else {
        form.style.display = 'none';
    }
}

// Save profile changes
function saveProfile() {
    const newMotoId = document.getElementById('edit-moto-id').value.trim();
    const newPhone = document.getElementById('edit-phone').value.trim();
    
    if (newMotoId) {
        currentUser.motoId = newMotoId;
    }
    if (newPhone) {
        currentUser.phone = newPhone;
    }
    
    localStorage.setItem('battery_swap_user', JSON.stringify(currentUser));
    
    // Update display
    document.getElementById('profile-name-display').textContent = currentUser.name || 'Rider';
    document.getElementById('profile-phone-display').textContent = currentUser.phone || '';
    document.getElementById('rider-name').textContent = currentUser.name || 'Rider';
    document.getElementById('rider-phone').textContent = currentUser.phone || '';
    
    document.getElementById('edit-profile-form').style.display = 'none';
    showToast('Profile updated successfully!', 'success');
}

// Share location
let locationSharing = false;
function shareLocation() {
    if (!locationSharing) {
        // Request location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    locationSharing = true;
                    userLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };
                    
                    document.getElementById('share-location-btn').innerHTML = '<i class="fas fa-stop-circle"></i> Stop Sharing';
                    document.getElementById('share-location-btn').style.background = '#F44336';
                    document.getElementById('location-shared').style.display = 'block';
                    
                    showToast('Location sharing started!', 'success');
                },
                (error) => {
                    showToast('Could not get location: ' + error.message, 'error');
                }
            );
        } else {
            showToast('Location not supported', 'error');
        }
    } else {
        // Stop sharing
        locationSharing = false;
        document.getElementById('share-location-btn').innerHTML = '<i class="fas fa-location-arrow"></i> Share My Location';
        document.getElementById('share-location-btn').style.background = '#2196F3';
        document.getElementById('location-shared').style.display = 'none';
        showToast('Location sharing stopped', 'info');
    }
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { 
        switchPage, 
        switchView, 
        handleLogout,
        toggleAIWidget,
        toggleChatWidget,
        openReservationModal,
        closeReservationModal,
        sendAIMessage,
        sendChatMessage,
        requestBattery
    };
}
