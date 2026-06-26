const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Member = require('../models/Member');
const logActivity = require('../utils/activityLogger');

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'supersecretjwtkey12345!', {
    expiresIn: '30d',
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Private/Admin/Manager
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role, memberId } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // If not admin/manager making the request, check if there are any users in the db (allow first setup)
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      // Must be logged in, and role must be admin or manager
      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'manager')) {
        return res.status(403).json({ success: false, message: 'Not authorized to register new accounts' });
      }
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: role || 'member',
    });

    // Link to member if memberId provided
    if (memberId) {
      const member = await Member.findById(memberId);
      if (member) {
        member.user = user._id;
        if (!member.email) {
          member.email = email;
        }
        await member.save();
      }
    }

    // Log activity
    const performedBy = req.user ? req.user._id : user._id;
    await logActivity('REGISTER_USER', `Created user account for ${name} (${email}) as ${role || 'member'}`, performedBy);

    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if active
    if (user.status === 'inactive') {
      return res.status(403).json({ success: false, message: 'Account is inactive. Please contact your manager.' });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Create token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    
    // Find associated member details if any
    const member = await Member.findOne({ user: user._id });

    res.status(200).json({
      success: true,
      user,
      member: member || null,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Update fields
    if (req.body.name) user.name = req.body.name;
    if (req.body.email) user.email = req.body.email;

    // Update password if provided
    if (req.body.password) {
      user.password = req.body.password;
    }

    await user.save();

    await logActivity('UPDATE_PROFILE', `Updated own profile settings`, user._id);

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
};
