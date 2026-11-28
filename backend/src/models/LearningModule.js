const mongoose = require('mongoose');

const learningModuleSchema = new mongoose.Schema(
  {
    trackId: { type: mongoose.Schema.Types.ObjectId, ref: 'LearningTrack', required: true },
    order: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: '' },
    estimatedMinutes: { type: Number, default: 45 },
    objectives: [{ type: String }],
    resources: [
      {
        title: String,
        url: String,
        type: { type: String, enum: ['Article', 'Video', 'Docs', 'Practice'], default: 'Article' },
      },
    ],
    documentationLinks: [{ label: String, url: String }],
    practicalAssignment: { type: String, default: '' },
    checklist: [{ type: String }],
    quiz: [
      {
        question: String,
        options: [String],
        correctIndex: Number,
        explanation: String,
      },
    ],
  },
  { timestamps: true, collection: 'LearningModules' }
);

module.exports = mongoose.model('LearningModule', learningModuleSchema);
