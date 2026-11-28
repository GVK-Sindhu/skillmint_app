const mongoose = require('mongoose');

const sessionRegistrationSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'MentorSession', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['registered', 'cancelled', 'attended'], default: 'registered' },
  },
  { timestamps: true, collection: 'SessionRegistrations' }
);

sessionRegistrationSchema.index({ sessionId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('SessionRegistration', sessionRegistrationSchema);
