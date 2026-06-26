const Deposit = require('../models/Deposit');
const Member = require('../models/Member');
const logActivity = require('../utils/activityLogger');

// @desc    Get all deposits
// @route   GET /api/deposits
// @access  Private
const getDeposits = async (req, res, next) => {
  try {
    const { memberId, month } = req.query;
    let query = {};

    if (memberId) {
      query.member = memberId;
    }

    if (month) {
      // Find for a specific month (format: YYYY-MM)
      const [year, m] = month.split('-');
      const startOfMonth = new Date(year, parseInt(m) - 1, 1);
      const endOfMonth = new Date(year, parseInt(m), 0, 23, 59, 59, 999);
      query.date = { $gte: startOfMonth, $lte: endOfMonth };
    }

    const deposits = await Deposit.find(query)
      .populate('member', 'fullName status phone')
      .populate('recordedBy', 'name')
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      count: deposits.length,
      data: deposits,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create deposit
// @route   POST /api/deposits
// @access  Private/Admin/Manager
const createDeposit = async (req, res, next) => {
  try {
    const { memberId, amount, description, date } = req.body;

    const member = await Member.findById(memberId);
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    const deposit = await Deposit.create({
      member: memberId,
      amount,
      description,
      date: date || new Date(),
      recordedBy: req.user._id,
    });

    await logActivity('CREATE_DEPOSIT', `Recorded deposit of ৳${amount} for ${member.fullName}`, req.user._id);

    const populated = await Deposit.findById(deposit._id)
      .populate('member', 'fullName status phone')
      .populate('recordedBy', 'name');

    res.status(201).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update deposit
// @route   PUT /api/deposits/:id
// @access  Private/Admin/Manager
const updateDeposit = async (req, res, next) => {
  try {
    let deposit = await Deposit.findById(req.params.id).populate('member', 'fullName');

    if (!deposit) {
      return res.status(404).json({ success: false, message: 'Deposit log not found' });
    }

    const { memberId, amount, description, date } = req.body;

    if (memberId) {
      const member = await Member.findById(memberId);
      if (!member) {
        return res.status(404).json({ success: false, message: 'Member not found' });
      }
      deposit.member = memberId;
    }

    deposit.amount = amount !== undefined ? amount : deposit.amount;
    deposit.description = description !== undefined ? description : deposit.description;
    deposit.date = date || deposit.date;
    deposit.recordedBy = req.user._id;

    await deposit.save();

    await logActivity('UPDATE_DEPOSIT', `Updated deposit record for ${deposit.member.fullName} to ৳${deposit.amount}`, req.user._id);

    const populated = await Deposit.findById(deposit._id)
      .populate('member', 'fullName status phone')
      .populate('recordedBy', 'name');

    res.status(200).json({
      success: true,
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete deposit
// @route   DELETE /api/deposits/:id
// @access  Private/Admin/Manager
const deleteDeposit = async (req, res, next) => {
  try {
    const deposit = await Deposit.findById(req.params.id).populate('member', 'fullName');

    if (!deposit) {
      return res.status(404).json({ success: false, message: 'Deposit record not found' });
    }

    await Deposit.findByIdAndDelete(req.params.id);

    await logActivity('DELETE_DEPOSIT', `Deleted deposit record of ৳${deposit.amount} for ${deposit.member.fullName}`, req.user._id);

    res.status(200).json({
      success: true,
      message: 'Deposit record deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDeposits,
  createDeposit,
  updateDeposit,
  deleteDeposit,
};
