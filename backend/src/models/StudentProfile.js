const mongoose = require('mongoose');

const studentProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    collegeName: { type: String, required: true, trim: true },
    branch: { type: String, required: true, trim: true },
    graduationYear: { type: Number, required: true },
    currentYear: { type: String, required: true, trim: true },
    technicalInterests: [{ type: String, trim: true }],
    codingLinks: {
      github: { type: String, default: '' },
      leetcode: { type: String, default: '' },
      codolio: { type: String, default: '' },
      linkedin: { type: String, default: '' },
    },
    bio: { type: String, default: '' },
    xp: { type: Number, default: 0 },
    streakDays: { type: Number, default: 1 },
    learningHours: { type: Number, default: 0 },
    weeklyActivity: [
      {
        day: String,
        hours: Number,
        problemsSolved: Number,
        tasksCompleted: Number,
      },
    ],
    badges: [
      {
        id: String,
        name: String,
        description: String,
        icon: String,
        earnedAt: Date,
      },
    ],
    bookmarkedOpportunityIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity' }],
  },
  { timestamps: true, collection: 'StudentProfiles' }
);

module.exports = mongoose.model('StudentProfile', studentProfileSchema);
