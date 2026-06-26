const Member = require('../models/Member');
const Meal = require('../models/Meal');
const Expense = require('../models/Expense');
const Deposit = require('../models/Deposit');
const ActivityLog = require('../models/ActivityLog');

// Helper to parse month string "YYYY-MM" into Date range
const getMonthRange = (monthStr) => {
  const date = monthStr ? new Date(monthStr + '-01') : new Date();
  const year = date.getFullYear();
  const month = date.getMonth(); // 0-indexed

  const start = new Date(year, month, 1, 0, 0, 0, 0);
  const end = new Date(year, month + 1, 0, 23, 59, 59, 999);

  return { start, end, label: date.toLocaleString('default', { month: 'long', year: 'numeric' }) };
};

// @desc    Get monthly calculation sheet (totals, meal rate, member costs, and balances)
// @route   GET /api/calculations/summary
// @access  Private
const getMonthlySummary = async (req, res, next) => {
  try {
    const { month } = req.query; // format: YYYY-MM
    const { start, end, label } = getMonthRange(month);

    // 1. Fetch all members
    const members = await Member.find().sort({ fullName: 1 });

    // 2. Fetch all meals in range
    const meals = await Meal.find({
      date: { $gte: start, $lte: end },
    });

    // 3. Fetch all expenses in range
    const expenses = await Expense.find({
      date: { $gte: start, $lte: end },
    });

    // 4. Fetch all deposits in range
    const deposits = await Deposit.find({
      date: { $gte: start, $lte: end },
    });

    // Calculate totals
    const totalMealsCount = meals.reduce((sum, m) => sum + (m.total || 0), 0);
    const totalExpensesAmount = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalDepositsAmount = deposits.reduce((sum, d) => sum + (d.amount || 0), 0);

    const mealRate = totalMealsCount > 0 ? totalExpensesAmount / totalMealsCount : 0;

    // Map meals by member
    const memberMealsMap = {};
    meals.forEach((m) => {
      const mId = m.member.toString();
      if (!memberMealsMap[mId]) {
        memberMealsMap[mId] = { breakfast: 0, lunch: 0, dinner: 0, total: 0 };
      }
      memberMealsMap[mId].breakfast += m.breakfast || 0;
      memberMealsMap[mId].lunch += m.lunch || 0;
      memberMealsMap[mId].dinner += m.dinner || 0;
      memberMealsMap[mId].total += m.total || 0;
    });

    // Map deposits by member
    const memberDepositsMap = {};
    deposits.forEach((d) => {
      const mId = d.member.toString();
      memberDepositsMap[mId] = (memberDepositsMap[mId] || 0) + (d.amount || 0);
    });

    // Compile member-wise reports
    const memberSummaries = members.map((member) => {
      const mId = member._id.toString();
      const mealStats = memberMealsMap[mId] || { breakfast: 0, lunch: 0, dinner: 0, total: 0 };
      const deposit = memberDepositsMap[mId] || 0;
      const cost = mealStats.total * mealRate;
      const balance = deposit - cost;

      return {
        memberId: member._id,
        fullName: member.fullName,
        phone: member.phone,
        status: member.status,
        meals: mealStats,
        deposit,
        cost,
        balance, // positive is surplus (balance), negative is due
      };
    });

    res.status(200).json({
      success: true,
      monthLabel: label,
      summary: {
        totalMeals: totalMealsCount,
        totalExpenses: totalExpensesAmount,
        totalDeposits: totalDepositsAmount,
        mealRate,
      },
      members: memberSummaries,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dashboard metrics, charts, and activity log
// @route   GET /api/calculations/dashboard
// @access  Private
const getDashboardData = async (req, res, next) => {
  try {
    const { month } = req.query; // format: YYYY-MM
    const { start, end } = getMonthRange(month);

    // Overall metrics (cumulative active records)
    const totalMembers = await Member.countDocuments({ status: 'active' });

    // Current month logs
    const meals = await Meal.find({ date: { $gte: start, $lte: end } });
    const expenses = await Expense.find({ date: { $gte: start, $lte: end } });
    const deposits = await Deposit.find({ date: { $gte: start, $lte: end } });

    const totalMeals = meals.reduce((sum, m) => sum + (m.total || 0), 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalDeposits = deposits.reduce((sum, d) => sum + (d.amount || 0), 0);

    const mealRate = totalMeals > 0 ? totalExpenses / totalMeals : 0;

    // Charts: Expense by Category
    const categoryTotals = {
      Market: 0,
      'Gas Bill': 0,
      'Electricity Bill': 0,
      'Internet Bill': 0,
      Others: 0,
    };
    expenses.forEach((e) => {
      if (categoryTotals[e.category] !== undefined) {
        categoryTotals[e.category] += e.amount;
      } else {
        categoryTotals['Others'] += e.amount;
      }
    });
    const expenseChartData = Object.keys(categoryTotals).map((cat) => ({
      name: cat,
      value: categoryTotals[cat],
    }));

    // Charts: Daily Meals and Expenses
    // Generate dates map for the target month
    const dailyMap = {};
    const daysInMonth = end.getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const dayStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      dailyMap[dayStr] = { date: dayStr, day: d, meals: 0, expenses: 0 };
    }

    meals.forEach((m) => {
      const dayStr = m.date.toISOString().split('T')[0];
      if (dailyMap[dayStr]) {
        dailyMap[dayStr].meals += m.total || 0;
      }
    });

    expenses.forEach((e) => {
      const dayStr = e.date.toISOString().split('T')[0];
      if (dailyMap[dayStr]) {
        dailyMap[dayStr].expenses += e.amount || 0;
      }
    });

    const dailyChartData = Object.values(dailyMap).sort((a, b) => a.day - b.day);

    // Fetch last 10 activity logs
    const activityLogs = await ActivityLog.find()
      .populate('performedBy', 'name email role')
      .sort({ timestamp: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      stats: {
        totalMembers,
        totalMeals,
        totalExpenses,
        totalDeposits,
        mealRate,
      },
      charts: {
        expenseByCategory: expenseChartData,
        dailyActivity: dailyChartData,
      },
      activityLogs,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMonthlySummary,
  getDashboardData,
};
