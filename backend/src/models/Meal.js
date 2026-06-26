const mongoose = require('mongoose');

const mealSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      required: [true, 'Please associate a member'],
    },
    date: {
      type: Date,
      required: [true, 'Please add a date'],
    },
    breakfast: {
      type: Number,
      default: 0,
      min: [0, 'Meals cannot be negative'],
    },
    lunch: {
      type: Number,
      default: 0,
      min: [0, 'Meals cannot be negative'],
    },
    dinner: {
      type: Number,
      default: 0,
      min: [0, 'Meals cannot be negative'],
    },
    total: {
      type: Number,
      default: 0,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Auto calculate total meals before save
mealSchema.pre('save', function (next) {
  this.total = this.breakfast + this.lunch + this.dinner;
  next();
});

// Compound index to ensure one meal record per member per date (ignoring time)
mealSchema.index({ member: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Meal', mealSchema);
