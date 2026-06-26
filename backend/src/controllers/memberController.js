const Member = require('../models/Member');
const User = require('../models/User');
const Meal = require('../models/Meal');
const Deposit = require('../models/Deposit');
const Expense = require('../models/Expense');
const logActivity = require('../utils/activityLogger');

// @desc    Get all members
// @route   GET /api/members
// @access  Private
const getMembers = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    let query = {};

    // Filter by status if provided
    if (status && status !== 'all') {
      query.status = status;
    }

    // Search by name, phone, or email
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
      ];
    }

    const members = await Member.find(query)
      .populate('user', 'name email role status')
      .sort({ fullName: 1 });

    res.status(200).json({
      success: true,
      count: members.length,
      data: members,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single member
// @route   GET /api/members/:id
// @access  Private
const getMember = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.id).populate('user', 'name email role status');

    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    res.status(200).json({
      success: true,
      data: member,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create member
// @route   POST /api/members
// @access  Private/Admin/Manager
const createMember = async (req, res, next) => {
  try {
    const { fullName, phone, email, address, joiningDate, status } = req.body;

    // Check if email already exists
    if (email) {
      const emailExists = await Member.findOne({ email });
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Member email already registered' });
      }
    }

    const member = await Member.create({
      fullName,
      phone,
      email,
      address,
      joiningDate: joiningDate || undefined,
      status: status || 'active',
    });

    await logActivity('CREATE_MEMBER', `Created member record for ${fullName}`, req.user._id);

    res.status(201).json({
      success: true,
      data: member,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update member
// @route   PUT /api/members/:id
// @access  Private/Admin/Manager
const updateMember = async (req, res, next) => {
  try {
    let member = await Member.findById(req.params.id);

    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    // Verify email unique if changing
    if (req.body.email && req.body.email !== member.email) {
      const emailExists = await Member.findOne({ email: req.body.email });
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Member email already registered' });
      }
    }

    member = await Member.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    // If the logged-in user is admin, and userRole is provided, and member has a user account
    if (req.user.role === 'admin' && req.body.userRole && member.user) {
      const allowedRoles = ['admin', 'manager', 'member'];
      if (allowedRoles.includes(req.body.userRole)) {
        await User.findByIdAndUpdate(member.user, { role: req.body.userRole });
        await logActivity('UPDATE_USER_ROLE', `Updated login role for ${member.fullName} to ${req.body.userRole}`, req.user._id);
      }
    }

    // If member status becomes inactive, and has associated user, also set user status to inactive
    if (req.body.status === 'inactive' && member.user) {
      await User.findByIdAndUpdate(member.user, { status: 'inactive' });
    } else if (req.body.status === 'active' && member.user) {
      await User.findByIdAndUpdate(member.user, { status: 'active' });
    }

    await logActivity('UPDATE_MEMBER', `Updated member record for ${member.fullName}`, req.user._id);

    res.status(200).json({
      success: true,
      data: member,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete member
// @route   DELETE /api/members/:id
// @access  Private/Admin
const deleteMember = async (req, res, next) => {
  try {
    const member = await Member.findById(req.params.id);

    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found' });
    }

    // Cascade delete: Remove linked meals, deposits, expenses
    await Meal.deleteMany({ member: member._id });
    await Deposit.deleteMany({ member: member._id });
    await Expense.deleteMany({ spender: member._id });

    // Delete associated login user account if exists
    if (member.user) {
      await User.findByIdAndDelete(member.user);
    }

    // Delete the member
    await Member.findByIdAndDelete(req.params.id);

    await logActivity('DELETE_MEMBER', `Deleted member ${member.fullName} and cleared all linked transaction histories`, req.user._id);

    res.status(200).json({
      success: true,
      message: 'Member and all associated logs deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMembers,
  getMember,
  createMember,
  updateMember,
  deleteMember,
};
