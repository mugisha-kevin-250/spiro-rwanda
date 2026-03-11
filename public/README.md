# RW Battery Swap - Electric Motorbike Battery Reservation System

A complete application for electric motorbike riders in Rwanda to reserve and swap batteries at charging stations.

## Features

### For Motards (Riders)
- **Secure Authentication**: Login/Register with phone number and password
- **Interactive Map**: View all battery stations on Google Maps
- **Real-time Availability**: See station status (available, limited, full)
- **Easy Reservations**: Select station → Confirm → Pay
- **Order Tracking**: Dashboard to track active orders and payment history
- **Mobile Money Payment**: MTN and Airtel Money integration
- **Notifications**: Real-time alerts for order approval and battery ready

### For Admins & Technicians
- **Admin Dashboard**: Monitor all stations and incoming requests
- **Request Management**: Approve or assign batteries to orders
- **Inventory Management**: Track battery status and availability
- **Order Processing**: Update battery status (available, reserved, in_use)

## Technology Stack

- **Backend**: Node.js + Express
- **Database**: MongoDB
- **Real-time**: Socket.io
- **Frontend**: Vanilla JavaScript + CSS3
- **Maps**: Google Maps API
- **Payments**: Mobile Money (MTN/Airtel)

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB
- Google Maps API Key

### Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd rwbattery-swap
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   Create a `.env` file in the root directory:
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/rwbattery
   JWT_SECRET=your-super-secret-jwt-key
   GOOGLE_MAPS_API_KEY=your-google-maps-api-key
   ```

4. **Start MongoDB**
   Make sure MongoDB is running on your system.

5. **Start the server**
   ```bash
   npm start
   ```

6. **Access the application**
   Open `http://localhost:3000` in your browser.

## Default Credentials

### Admin Account
- **Phone**: 250780000001
- **Password**: admin123

### Test Motard
Register a new account or use the pre-seeded test accounts.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Stations
- `GET /api/stations` - Get all stations
- `GET /api/stations/:stationId` - Get station details
- `POST /api/stations` - Create station (admin)
- `PUT /api/stations/:stationId` - Update station

### Batteries
- `GET /api/batteries` - Get all batteries
- `POST /api/batteries` - Add battery (admin/technician)
- `PUT /api/batteries/:batteryId/status` - Update battery status

### Orders
- `GET /api/orders` - Get user orders
- `POST /api/orders` - Create new order
- `PUT /api/orders/:orderId/approve` - Approve order (admin)
- `PUT /api/orders/:orderId/start` - Start order
- `PUT /api/orders/:orderId/complete` - Complete order
- `PUT /api/orders/:orderId/pay` - Pay for order
- `PUT /api/orders/:orderId/cancel` - Cancel order

### Payments
- `POST /api/payment/mobile-money` - Process mobile money payment

## Features in Detail

### Auto-Expire Reservations
- Orders automatically expire after 12 hours
- Background job runs every 5 minutes to check expired orders
- Batteries are released back to available pool

### Notification System
- Real-time notifications via WebSocket
- Alerts for: Order approved, Battery ready, Reservation expiring

### Map Integration
- Google Maps with custom markers
- Color-coded station status
- Info windows with station details

### Payment System
- Fixed rate: 100 RWF per 12 hours
- MTN Mobile Money & Airtel Money support
- Payment status tracking (pending/paid)

## Project Structure

```
rwbattery-swap/
├── server.js           # Main server file with API routes
├── package.json       # Dependencies and scripts
├── public/
│   ├── index.html      # Main HTML file
│   ├── styles.css      # Application styles
│   └── app.js          # Frontend JavaScript
└── README.md           # This file
```

## License

MIT License

## Support

For support, please contact the development team or open an issue on the repository.
