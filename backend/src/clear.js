require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Member = require('./models/Member');
const Meal = require('./models/Meal');
const Expense = require('./models/Expense');
const Deposit = require('./models/Deposit');
const ActivityLog = require('./models/ActivityLog');

const clearDatabase = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart-mass-db');
    console.log('Connected to DB for database clean...');

    // Clear all transaction collections
    await Member.deleteMany({});
    await Meal.deleteMany({});
    await Expense.deleteMany({});
    await Deposit.deleteMany({});
    await ActivityLog.deleteMany({});
    await User.deleteMany({});
    console.log('Removed all demo records, members, and transactions...');

    // Create the default administrator account
    const adminUser = await User.create({
      name: 'System Admin',
      email: 'admin@smartmass.com',
      password: 'password123',
      role: 'admin',
    });

    // Create an initialization log
    await ActivityLog.create({
      action: 'SYSTEM_INIT',
      details: 'Demo data removed. Database initialized and ready for production.',
      performedBy: adminUser._id,
    });

    console.log('----------------------------------------------------');
    console.log('Database Initialized & Demo Data Removed Successfully!');
    console.log('Use this account to log in and configure your mess:');
    console.log('Admin Email: admin@smartmass.com');
    console.log('Password: password123');
    console.log('----------------------------------------------------');

    process.exit(0);
  } catch (error) {
    console.error('Error cleaning database:', error.message);
    process.exit(1);
  }
};

clearDatabase();
