const express = require('express');
const {
  getMonthlySummary,
  getDashboardData,
} = require('../controllers/calcController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect); // Secure all calculation routes

router.get('/summary', getMonthlySummary);
router.get('/dashboard', getDashboardData);

module.exports = router;
