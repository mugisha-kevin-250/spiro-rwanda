// Quick fix script for seeding stations
const mongoose = require('mongoose');

const StationSchema = new mongoose.Schema({
  stationId: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    address: { type: String, required: true }
  },
  capacity: { type: Number, required: true },
  availableSlots: { type: Number, required: true },
  status: { type: String, enum: ['active', 'inactive', 'maintenance'], default: 'active' },
  createdAt: { type: Date, default: Date.now }
});

const BatterySchema = new mongoose.Schema({
  batteryId: { type: String, unique: true, required: true },
  stationId: { type: String, ref: 'Station', required: true },
  status: { 
    type: String, 
    enum: ['available', 'reserved', 'in_use', 'charging', 'maintenance', 'sold'], 
    default: 'available' 
  },
  chargeLevel: { type: Number, default: 100 },
  health: { type: Number, default: 100 },
  assignedTo: { type: String, ref: 'User' },
  reservedBy: { type: String, ref: 'User' },
  isAlive: { type: Boolean, default: true },
  purchasedBy: { type: String, ref: 'User' },
  createdAt: { type: Date, default: Date.now }
});

const Station = mongoose.model('Station', StationSchema);
const Battery = mongoose.model('Battery', BatterySchema);

const stations = [
  { stationId: 'STN-001', name: 'Kigali Central Station', location: { latitude: -1.9706, longitude: 30.0444, address: 'Kigali City Center, KN 3 Ave' }, capacity: 20, availableSlots: 20, status: 'active' },
  { stationId: 'STN-002', name: 'Nyamirambo Station', location: { latitude: -1.9856, longitude: 30.0592, address: 'Nyamirambo, Kigali' }, capacity: 15, availableSlots: 15, status: 'active' },
  { stationId: 'STN-003', name: 'Gasabo Station', location: { latitude: -1.9520, longitude: 30.1547, address: 'Gasabo District, Kigali' }, capacity: 25, availableSlots: 25, status: 'active' },
  { stationId: 'STN-004', name: 'Musanze Station', location: { latitude: -1.4990, longitude: 29.6350, address: 'Musanze, Northern Province' }, capacity: 12, availableSlots: 12, status: 'active' },
  { stationId: 'STN-005', name: 'Rubavu Station', location: { latitude: -1.6833, longitude: 29.2500, address: 'Rubavu, Western Province' }, capacity: 18, availableSlots: 18, status: 'active' }
];

async function seed() {
  try {
    await mongoose.connect('mongodb://localhost:27017/rwbattery');
    
    // Clear existing data
    await Battery.deleteMany({});
    await Station.deleteMany({});
    
    // Insert stations
    await Station.insertMany(stations);
    console.log('Stations created');
    
    // Insert batteries
    let batteryNum = 1;
    for (const station of stations) {
      for (let i = 0; i < station.capacity - 3; i++) {
        await Battery.create({
          batteryId: `BAT-${String(batteryNum).padStart(3, '0')}`,
          stationId: station.stationId,
          status: 'available',
          chargeLevel: Math.floor(Math.random() * 20) + 80,
          isAlive: true
        });
        batteryNum++;
      }
    }
    console.log('Batteries created');
    
    mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
}

seed();
