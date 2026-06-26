const express = require('express');
const {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect); // Secure all expense routes

router
  .route('/')
  .get(getExpenses)
  .post(authorize('admin', 'manager'), createExpense);

router
  .route('/:id')
  .put(authorize('admin', 'manager'), updateExpense)
  .delete(authorize('admin', 'manager'), deleteExpense);

module.exports = router;
