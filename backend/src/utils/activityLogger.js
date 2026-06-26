const ActivityLog = require('../models/ActivityLog');

const logActivity = async (action, details, performedBy) => {
  try {
    await ActivityLog.create({
      action,
      details,
      performedBy,
    });
  } catch (error) {
    console.error('Failed to log activity:', error.message);
  }
};

module.exports = logActivity;
