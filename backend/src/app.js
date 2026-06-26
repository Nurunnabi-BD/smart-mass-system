const express = require('express');
const cors = require('cors');
const { errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const memberRoutes = require('./routes/memberRoutes');
const mealRoutes = require('./routes/mealRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const depositRoutes = require('./routes/depositRoutes');
const calcRoutes = require('./routes/calcRoutes');
const logRoutes = require('./routes/logRoutes');

const app = express();

// Middleware
app.use(cors({
  origin: '*', // In production, replace with specific domain
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/deposits', depositRoutes);
app.use('/api/calculations', calcRoutes);
app.use('/api/logs', logRoutes);

// Base route
app.get('/', (req, res) => {
  res.status(200).json({ message: 'Welcome to the Smart Mass Management System API' });
});

// Error Handler
app.use(errorHandler);

module.exports = app;
