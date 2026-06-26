const express = require('express');
const {
  getMembers,
  getMember,
  createMember,
  updateMember,
  deleteMember,
} = require('../controllers/memberController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect); // Secure all member routes

router
  .route('/')
  .get(getMembers)
  .post(authorize('admin', 'manager'), createMember);

router
  .route('/:id')
  .get(getMember)
  .put(authorize('admin', 'manager'), updateMember)
  .delete(authorize('admin'), deleteMember);

module.exports = router;
