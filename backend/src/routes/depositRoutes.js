const express = require('express');
const {
  getDeposits,
  createDeposit,
  updateDeposit,
  deleteDeposit,
} = require('../controllers/depositController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect); // Secure all deposit routes

router
  .route('/')
  .get(getDeposits)
  .post(authorize('admin', 'manager'), createDeposit);

router
  .route('/:id')
  .put(authorize('admin', 'manager'), updateDeposit)
  .delete(authorize('admin', 'manager'), deleteDeposit);

module.exports = router;
