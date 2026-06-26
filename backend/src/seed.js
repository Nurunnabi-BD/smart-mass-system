require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Member = require('./models/Member');
const Meal = require('./models/Meal');
const Expense = require('./models/Expense');
const Deposit = require('./models/Deposit');
const ActivityLog = require('./models/ActivityLog');

const seedData = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart-mass-db');
    console.log('Connected to DB for seeding...');

    // Clear existing data
    await User.deleteMany();
    await Member.deleteMany();
    await Meal.deleteMany();
    await Expense.deleteMany();
    await Deposit.deleteMany();
    await ActivityLog.deleteMany();
    console.log('Cleaned old records...');

    // 1. Create Users
    console.log('Seeding users...');
    const adminUser = await User.create({
      name: 'System Admin',
      email: 'admin@smartmass.com',
      password: 'password123',
      role: 'admin',
    });

    const managerUser = await User.create({
      name: 'Mess Manager',
      email: 'manager@smartmass.com',
      password: 'password123',
      role: 'manager',
    });

    const memberUser = await User.create({
      name: 'Tanvir Rahman',
      email: 'tanvir@smartmass.com',
      password: 'password123',
      role: 'member',
    });

    // 2. Create Members
    console.log('Seeding members...');
    const member1 = await Member.create({
      fullName: 'Tanvir Rahman',
      phone: '01712345678',
      email: 'tanvir@smartmass.com',
      address: 'Room 201, Green Hall',
      joiningDate: new Date('2026-01-01'),
      status: 'active',
      user: memberUser._id,
    });

    const member2 = await Member.create({
      fullName: 'Sadia Islam',
      phone: '01812345678',
      email: 'sadia@smartmass.com',
      address: 'Room 202, Green Hall',
      joiningDate: new Date('2026-02-15'),
      status: 'active',
      user: managerUser._id, // Linking Manager to this Member
    });

    const member3 = await Member.create({
      fullName: 'Ahsan Habib',
      phone: '01912345678',
      email: 'ahsan@smartmass.com',
      address: 'Room 203, Green Hall',
      joiningDate: new Date('2026-03-10'),
      status: 'active',
    });

    const member4 = await Member.create({
      fullName: 'Fahmida Khan',
      phone: '01512345678',
      email: 'fahmida@smartmass.com',
      address: 'Room 204, Green Hall',
      joiningDate: new Date('2026-04-01'),
      status: 'active',
    });

    const member5 = await Member.create({
      fullName: 'Kazi Arif',
      phone: '01612345678',
      email: 'arif@smartmass.com',
      address: 'Room 205, Green Hall',
      joiningDate: new Date('2026-05-01'),
      status: 'inactive',
    });

    // 3. Create Deposits (Current Month)
    console.log('Seeding deposits...');
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed

    const deposits = [
      { member: member1._id, amount: 4000, date: new Date(currentYear, currentMonth, 2), description: 'Initial Deposit', recordedBy: managerUser._id },
      { member: member2._id, amount: 4500, date: new Date(currentYear, currentMonth, 3), description: 'Initial Deposit', recordedBy: managerUser._id },
      { member: member3._id, amount: 4000, date: new Date(currentYear, currentMonth, 2), description: 'Initial Deposit', recordedBy: managerUser._id },
      { member: member4._id, amount: 3500, date: new Date(currentYear, currentMonth, 4), description: 'First Deposit', recordedBy: managerUser._id },
      { member: member1._id, amount: 1000, date: new Date(currentYear, currentMonth, 15), description: 'Second Deposit', recordedBy: managerUser._id },
    ];
    await Deposit.insertMany(deposits);

    // 4. Create Expenses (Current Month)
    console.log('Seeding expenses...');
    const expenses = [
      { category: 'Market', amount: 1200, description: 'Weekly groceries, Rice and Oil', date: new Date(currentYear, currentMonth, 3), spender: member1._id, recordedBy: managerUser._id },
      { category: 'Market', amount: 1500, description: 'Fish, Meat & Vegetables', date: new Date(currentYear, currentMonth, 7), spender: member3._id, recordedBy: managerUser._id },
      { category: 'Internet Bill', amount: 800, description: 'Broadband Wifi Bill', date: new Date(currentYear, currentMonth, 10), spender: null, recordedBy: managerUser._id },
      { category: 'Gas Bill', amount: 1000, description: 'Monthly LP Gas cylinder', date: new Date(currentYear, currentMonth, 12), spender: null, recordedBy: managerUser._id },
      { category: 'Market', amount: 1100, description: 'Spices and grocery refill', date: new Date(currentYear, currentMonth, 17), spender: member2._id, recordedBy: managerUser._id },
      { category: 'Electricity Bill', amount: 2000, description: 'Electricity usage bill', date: new Date(currentYear, currentMonth, 20), spender: null, recordedBy: managerUser._id },
      { category: 'Others', amount: 300, description: 'Kitchen cleaning items', date: new Date(currentYear, currentMonth, 22), spender: member4._id, recordedBy: managerUser._id },
    ];
    await Expense.insertMany(expenses);

    // 5. Create Daily Meals (Current Month, up to yesterday)
    console.log('Seeding meals...');
    const meals = [];
    const membersList = [member1, member2, member3, member4];

    // Seed for the last 20 days
    const daysToSeed = Math.min(now.getDate() - 1, 25);
    const endDay = daysToSeed > 0 ? daysToSeed : 1;

    for (let day = 1; day <= endDay; day++) {
      const mealDate = new Date(currentYear, currentMonth, day, 12, 0, 0);

      membersList.forEach((member) => {
        // Randomize meals for members: breakfast (0 or 1), lunch (0, 1, or 2), dinner (0, 1, or 2)
        const bf = Math.random() > 0.3 ? 1 : 0;
        const ln = Math.random() > 0.2 ? (Math.random() > 0.8 ? 2 : 1) : 0;
        const dn = Math.random() > 0.2 ? (Math.random() > 0.8 ? 2 : 1) : 0;
        const total = bf + ln + dn;

        meals.push({
          member: member._id,
          date: mealDate,
          breakfast: bf,
          lunch: ln,
          dinner: dn,
          total,
          recordedBy: managerUser._id,
        });
      });
    }
    await Meal.insertMany(meals);

    // 6. Create Initial Activity Log
    await ActivityLog.create({
      action: 'SYSTEM_SEED',
      details: 'Successfully seeded database with admin, manager, member records and mock transaction history.',
      performedBy: adminUser._id,
    });

    console.log('----------------------------------------------------');
    console.log('Database Seeding Completed Successfully!');
    console.log('Admin Account: admin@smartmass.com / password123');
    console.log('Manager Account: manager@smartmass.com / password123');
    console.log('Member Account: tanvir@smartmass.com / password123');
    console.log('----------------------------------------------------');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }
};

seedData();
