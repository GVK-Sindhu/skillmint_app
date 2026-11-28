const mongoose = require('mongoose');

const mentorProfileSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    background: { type: String, required: true, trim: true },
    areasOfExpertise: [{ type: String, trim: true }],
    experienceYears: { type: String, required: true, trim: true },
    shortIntro: { type: String, required: true, trim: true },
    githubUrl: { type: String, default: '' },
    linkedinUrl: { type: String, default: '' },
    approvalStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    approvalNotes: { type: String, default: '' },
    totalStudentsHelped: { type: Number, default: 0 },
  },
  { timestamps: true, collection: 'MentorProfiles' }
);

module.exports = mongoose.model('MentorProfile', mentorProfileSchema);
