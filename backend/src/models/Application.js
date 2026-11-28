const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    opportunityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity', required: true },
    status: {
      type: String,
      enum: ['Interested', 'Saved', 'Applied', 'Assessment', 'Interview', 'Selected', 'Rejected'],
      default: 'Interested',
    },
    appliedDate: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true, collection: 'Applications' }
);

applicationSchema.index({ studentId: 1, opportunityId: 1 }, { unique: true });

module.exports = mongoose.model('Application', applicationSchema);
