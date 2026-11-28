const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: {
      type: String,
      enum: ['Project', 'Certification', 'Hackathon', 'Internship', 'Coding Milestone'],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    issuerOrEvent: { type: String, default: '' },
    dateLabel: { type: String, default: '' },
    description: { type: String, default: '' },
    credentialUrl: { type: String, default: '' },
  },
  { timestamps: true, collection: 'Achievements' }
);

module.exports = mongoose.model('Achievement', achievementSchema);
