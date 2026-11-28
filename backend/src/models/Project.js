const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    technologies: [{ type: String }],
    githubUrl: { type: String, default: '' },
    demoUrl: { type: String, default: '' },
    screenshotUrl: { type: String, default: '' },
    highlights: { type: String, default: '' },
  },
  { timestamps: true, collection: 'Projects' }
);

module.exports = mongoose.model('Project', projectSchema);
