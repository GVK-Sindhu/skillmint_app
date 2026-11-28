const mongoose = require('mongoose');

const opportunitySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    organization: { type: String, required: true, trim: true },
    logoText: { type: String, default: 'SM' },
    type: {
      type: String,
      enum: [
        'Internships',
        'Full-Time Jobs',
        'Hackathons',
        'Coding Competitions',
        'Open-Source Programs',
        'Scholarships',
        'Student Developer Programs',
      ],
      required: true,
    },
    domain: { type: String, required: true, trim: true },
    requiredSkills: [{ type: String }],
    eligibility: { type: String, default: 'B.Tech / B.E. / MCA Students' },
    graduationYears: [{ type: Number }],
    experienceLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Final Year', 'Open to All'],
      default: 'Beginner',
    },
    workMode: { type: String, enum: ['Remote', 'On-site', 'Hybrid'], default: 'Remote' },
    location: { type: String, default: 'Remote' },
    deadline: { type: String, required: true },
    stipendOrPackage: { type: String, default: 'Unpaid / Recognition' },
    applyUrl: { type: String, default: 'https://example.com/demo-opportunity' },
    description: { type: String, default: '' },
    // Hackathon specific fields
    theme: { type: String, default: '' },
    teamSize: { type: String, default: '' },
    problemStatements: [{ type: String }],
    isDemoData: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, collection: 'Opportunities' }
);

module.exports = mongoose.model('Opportunity', opportunitySchema);
