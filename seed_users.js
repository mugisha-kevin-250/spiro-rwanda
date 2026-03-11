const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/rwbattery';

const userSchema = new mongoose.Schema({
    id: String,
    name: String,
    phone: String,
    password: String,
    role: String,
    country: String,
    language: String,
    balance: Number,
    createdAt: Date
});

const User = mongoose.model('User', userSchema);

async function seedUsers() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        // Drop the users collection to clear indexes
        await mongoose.connection.db.collection('users').drop().catch(() => {});
        console.log('Cleared existing users');

        // Add default users
        const users = [
            {
                id: 'USR-001',
                name: 'John Motard',
                phone: '250780000001',
                password: 'password123',
                role: 'motard',
                country: 'rwanda',
                language: 'en',
                balance: 5000,
                createdAt: new Date()
            },
            {
                id: 'USR-002',
                name: 'Marie Claire',
                phone: '250780000002',
                password: 'password123',
                role: 'motard',
                country: 'rwanda',
                language: 'en',
                balance: 3000,
                createdAt: new Date()
            },
            {
                id: 'USR-003',
                name: 'Paul Driver',
                phone: '250780000003',
                password: 'password123',
                role: 'motard',
                country: 'kenya',
                language: 'en',
                balance: 2000,
                createdAt: new Date()
            },
            {
                id: 'ADM-001',
                name: 'System Admin',
                phone: 'admin@powerswap.com',
                password: 'admin123',
                role: 'admin',
                country: 'rwanda',
                language: 'en',
                balance: 0,
                createdAt: new Date()
            },
            {
                id: 'STA-001',
                name: 'Kigali Central Station',
                phone: 'ST-001',
                password: 'station123',
                role: 'station',
                country: 'rwanda',
                language: 'en',
                balance: 0,
                createdAt: new Date()
            },
            {
                id: 'STA-002',
                name: 'Nyamirambo Swap Point',
                phone: 'ST-002',
                password: 'station123',
                role: 'station',
                country: 'rwanda',
                language: 'en',
                balance: 0,
                createdAt: new Date()
            }
        ];

        for (const user of users) {
            await User.create(user);
            console.log(`Created user: ${user.name} (${user.role})`);
        }

        console.log('All users seeded successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding users:', error);
        process.exit(1);
    }
}

seedUsers();
