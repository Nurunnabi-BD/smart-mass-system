const Meal = require('../models/Meal');
const Member = require('../models/Member');
const logActivity = require('../utils/activityLogger');

// @desc    Get meals list/history
// @route   GET /api/meals
// @access  Private
const getMeals = async (req, res, next) => {
  try {
    const { memberId, date, month } = req.query;
    let query = {};

    if (memberId) {
      query.member = memberId;
    }

    if (date) {
      // Find for a specific day
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      query.date = { $gte: startOfDay, $lte: endOfDay };
    } else if (month) {
      // Find for a specific month (format: YYYY-MM)
      const [year, m] = month.split('-');
      const startOfMonth = new Date(year, parseInt(m) - 1, 1);
      const endOfMonth = new Date(year, parseInt(m), 0, 23, 59, 59, 999);
      query.date = { $gte: startOfMonth, $lte: endOfMonth };
    }

    const meals = await Meal.find(query)
      .populate('member', 'fullName status phone')
      .populate('recordedBy', 'name')
      .sort({ date: -1, 'member.fullName': 1 });

    res.status(200).json({
      success: true,
      count: meals.length,
      data: meals,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk record daily meals for all members
// @route   POST /api/meals/bulk
// @access  Private/Admin/Manager
const bulkMealEntry = async (req, res, next) => {
  try {
    const { date, entries } = req.body; // entries: [{ member: 'id', breakfast: 1, lunch: 1, dinner: 1 }]

    if (!date || !entries || !Array.isArray(entries)) {
      return res.status(400).json({ success: false, message: 'Please provide a date and meal entries' });
    }

    const targetDate = new Date(date);
    targetDate.setHours(12, 0, 0, 0); // Normalize time to mid-day to prevent time zone shifts

    const operations = entries.map((entry) => {
      const total = (entry.breakfast || 0) + (entry.lunch || 0) + (entry.dinner || 0);
      return Meal.findOneAndUpdate(
        { member: entry.member, date: targetDate },
        {
          member: entry.member,
          date: targetDate,
          breakfast: entry.breakfast || 0,
          lunch: entry.lunch || 0,
          dinner: entry.dinner || 0,
          total,
          recordedBy: req.user._id,
        },
        { upsert: true, new: true, runValidators: true }
      );
    });

    const savedMeals = await Promise.all(operations);

    // Format date for logging
    const formattedDate = targetDate.toISOString().split('T')[0];
    await logActivity('BULK_MEALS_ENTRY', `Recorded daily meals for ${savedMeals.length} members on ${formattedDate}`, req.user._id);

    res.status(200).json({
      success: true,
      count: savedMeals.length,
      data: savedMeals,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update single meal log
// @route   PUT /api/meals/:id
// @access  Private/Admin/Manager
const updateMeal = async (req, res, next) => {
  try {
    const { breakfast, lunch, dinner } = req.body;
    let meal = await Meal.findById(req.params.id).populate('member', 'fullName');

    if (!meal) {
      return res.status(404).json({ success: false, message: 'Meal log not found' });
    }

    meal.breakfast = breakfast !== undefined ? breakfast : meal.breakfast;
    meal.lunch = lunch !== undefined ? lunch : meal.lunch;
    meal.dinner = dinner !== undefined ? dinner : meal.dinner;
    meal.recordedBy = req.user._id;

    await meal.save();

    await logActivity('UPDATE_MEAL', `Updated meal count for ${meal.member.fullName} on ${meal.date.toISOString().split('T')[0]}`, req.user._id);

    res.status(200).json({
      success: true,
      data: meal,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Self-service record individual meal selection
// @route   POST /api/meals/my-selection
// @access  Private
const upsertMyMealSelection = async (req, res, next) => {
  try {
    const { date, breakfast, lunch, dinner } = req.body;

    if (!date) {
      return res.status(400).json({ success: false, message: 'Please provide a date' });
    }

    // Find member associated with logged-in user
    const member = await Member.findOne({ user: req.user._id });
    if (!member) {
      return res.status(404).json({
        success: false,
        message: 'No associated member profile found for this user account. Contact administrator.',
      });
    }

    if (member.status === 'inactive') {
      return res.status(403).json({
        success: false,
        message: 'Your member profile is inactive. Meal booking is disabled.',
      });
    }

    const targetDate = new Date(date);
    targetDate.setHours(12, 0, 0, 0); // Normalize to midday

    const bf = Math.max(0, parseFloat(breakfast) || 0);
    const ln = Math.max(0, parseFloat(lunch) || 0);
    const dn = Math.max(0, parseFloat(dinner) || 0);
    const total = bf + ln + dn;

    const meal = await Meal.findOneAndUpdate(
      { member: member._id, date: targetDate },
      {
        member: member._id,
        date: targetDate,
        breakfast: bf,
        lunch: ln,
        dinner: dn,
        total,
        recordedBy: req.user._id,
      },
      { upsert: true, new: true, runValidators: true }
    );

    // Format date for logging
    const formattedDate = targetDate.toISOString().split('T')[0];
    await logActivity(
      'MEAL_SELECTION',
      `Member ${member.fullName} selected meals for ${formattedDate} (B:${bf}, L:${ln}, D:${dn})`,
      req.user._id
    );

    res.status(200).json({
      success: true,
      data: meal,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMeals,
  bulkMealEntry,
  updateMeal,
  upsertMyMealSelection,
};
