const mongoose = require('mongoose');

const mentorSessionSchema = new mongoose.Schema(
  {
    mentorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    domain: { type: String, required: true, trim: true },
    learningObjectives: [{ type: String }],
    date: { type: String, required: true },
    startTime: { type: String, required: true },
    durationMinutes: { type: Number, required: true, default: 60 },
    maxParticipants: { type: Number, required: true, default: 30 },
    meetingPlatform: {
      type: String,
      enum: ['Google Meet', 'Microsoft Teams', 'Zoom', 'Other'],
      default: 'Google Meet',
    },
    meetingUrl: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['upcoming', 'completed', 'cancelled'],
      default: 'upcoming',
    },
    recordingOrNotesUrl: { type: String, default: '' },
    isFreeVolunteer: { type: Boolean, default: true },
    shareCode: { type: String, required: true },
  },
  { timestamps: true, collection: 'MentorSessions' }
);

module.exports = mongoose.model('MentorSession', mentorSessionSchema);
