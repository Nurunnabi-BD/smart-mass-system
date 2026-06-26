const express = require('express');
const {
  getMeals,
  bulkMealEntry,
  updateMeal,
  upsertMyMealSelection,
} = require('../controllers/mealController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect); // Secure all meal routes

router.route('/').get(getMeals);
router.post('/my-selection', upsertMyMealSelection);
router.post('/bulk', authorize('admin', 'manager'), bulkMealEntry);
router.put('/:id', authorize('admin', 'manager'), updateMeal);

module.exports = router;
