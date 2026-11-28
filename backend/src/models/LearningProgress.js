const mongoose = require('mongoose');

const learningProgressSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    trackId: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningTrack', required: true },
    completedModuleIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'LearningModule' }],
    completedChecklistItems: [
      {
        moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningModule' },
        itemIndex: Number,
      },
    ],
    quizScores: [
      {
        moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningModule' },
        score: Number,
        total: Number,
        passed: Boolean,
        completedAt: Date,
      },
    ],
    lastAccessedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, collection: 'LearningProgress' }
);

learningProgressSchema.index({ studentId: 1, trackId: 1 }, { unique: true });

module.exports = mongoose.model('LearningProgress', learningProgressSchema);
