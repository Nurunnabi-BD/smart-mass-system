const Expense = require('../models/Expense');
const Member = require('../models/Member');
const logActivity = require('../utils/activityLogger');

// @desc    Get all expenses
// @route   GET /api/expenses
// @access  Private
const getExpenses = async (req, res, next) => {
  try {
    const { category, month, search } = req.query;
    let query = {};

    if (category && category !== 'all') {
      query.category = category;
    }

    if (month) {
      // Find for a specific month (format: YYYY-MM)
      const [year, m] = month.split('-');
      const startOfMonth = new Date(year, parseInt(m) - 1, 1);
      const endOfMonth = new Date(year, parseInt(m), 0, 23, 59, 59, 999);
      query.date = { $gte: startOfMonth, $lte: endOfMonth };
    }

    if (search) {
      query.description = { $regex: search, $options: 'i' };
    }

    const expenses = await Expense.find(query)
      .populate('spender', 'fullName')
      .populate('recordedBy', 'name')
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      count: expenses.length,
      data: expenses,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create expense
// @route   POST /api/expenses
// @access  Private/Admin/Manager
const createExpense = async (req, res, next) => {
  try {
    const { category, amount, description, date, spenderId } = req.body;

    const expense = await Expense.create({
      category,
      amount,
      description,
      date: date || new Date(),
      spender: spenderId || null,
      recordedBy: req.user._id,
    });

    await logActivity('CREATE_EXPENSE', `Added expense of ৳${amount} under ${category}`, req.user._id);

    // Populated return response
    const populated = await Expense.findById(expense._id)
      .populate('spender', 'fullName')
      .populate('recordedBy', 'name');

    res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
// @access  Private/Admin/Manager
const updateExpense = async (req, res, next) => {
  try {
    let expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense record not found' });
    }

    const { category, amount, description, date, spenderId } = req.body;

    expense.category = category || expense.category;
    expense.amount = amount !== undefined ? amount : expense.amount;
    expense.description = description !== undefined ? description : expense.description;
    expense.date = date || expense.date;
    expense.spender = spenderId !== undefined ? spenderId : expense.spender;
    expense.recordedBy = req.user._id;

    await expense.save();

    await logActivity('UPDATE_EXPENSE', `Updated expense log (ID: ${expense._id}) to ৳${expense.amount}`, req.user._id);

    const populated = await Expense.findById(expense._id)
      .populate('spender', 'fullName')
      .populate('recordedBy', 'name');

    res.status(200).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
// @access  Private/Admin/Manager
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);

    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense record not found' });
    }

    await Expense.findByIdAndDelete(req.params.id);

    await logActivity('DELETE_EXPENSE', `Deleted expense of ৳${expense.amount} under ${expense.category}`, req.user._id);

    res.status(200).json({
      success: true,
      message: 'Expense record deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
};
