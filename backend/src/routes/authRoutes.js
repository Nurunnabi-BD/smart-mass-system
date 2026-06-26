const express = require('express');
const {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Allow register without protect for initial installation setup
router.post('/register', (req, res, next) => {
  // If authorization header is present, run protect middleware first, else proceed directly
  if (req.headers.authorization) {
    protect(req, res, next);
  } else {
    next();
  }
}, registerUser);

router.post('/login', loginUser);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);

module.exports = router;
