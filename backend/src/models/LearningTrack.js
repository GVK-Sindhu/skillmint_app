const mongoose = require('mongoose');

const learningTrackSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      default: 'Beginner',
    },
    estimatedDuration: { type: String, required: true },
    prerequisites: [{ type: String }],
    icon: { type: String, default: 'code-slash' },
    accentColor: { type: String, default: '#1E3A6C' },
    isFeatured: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'LearningTracks' }
);

module.exports = mongoose.model('LearningTrack', learningTrackSchema);
