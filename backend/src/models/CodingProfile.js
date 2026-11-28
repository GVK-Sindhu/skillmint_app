const mongoose = require('mongoose');

const codingProfileSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    githubUsername: { type: String, default: '' },
    leetcodeUsername: { type: String, default: '' },
    codechefUsername: { type: String, default: '' },
    codeforcesUsername: { type: String, default: '' },
    gfgUsername: { type: String, default: '' },
    codolioProfileUrl: { type: String, default: '' },
    codolioUsername: { type: String, default: '' },
    // Synced GitHub metadata (from public GitHub API when synced)
    githubStats: {
      publicRepos: { type: Number, default: 0 },
      followers: { type: Number, default: 0 },
      following: { type: Number, default: 0 },
      avatarUrl: { type: String, default: '' },
      bio: { type: String, default: '' },
      topLanguages: [{ type: String }],
      lastSyncedAt: { type: Date, default: null },
      isLiveSynced: { type: Boolean, default: false },
    },
    // Coding statistics (clearly marked whether demo/manual or fetched from public API)
    dataSourceMode: {
      type: String,
      enum: ['demo_insights', 'manual_entry', 'live_public_api'],
      default: 'demo_insights',
    },
    codolioSyncNote: { type: String, default: 'Demo insights mode active' },
    lastCodolioSyncAt: { type: Date, default: null },
    stats: {
      totalProblemsSolved: { type: Number, default: 0 },
      easySolved: { type: Number, default: 0 },
      mediumSolved: { type: Number, default: 0 },
      hardSolved: { type: Number, default: 0 },
      currentStreak: { type: Number, default: 0 },
      platforms: {
        leetcode: { solved: { type: Number, default: 0 }, rating: { type: Number, default: 0 } },
        codechef: { solved: { type: Number, default: 0 }, rating: { type: Number, default: 0 } },
        codeforces: { solved: { type: Number, default: 0 }, rating: { type: Number, default: 0 } },
        gfg: { solved: { type: Number, default: 0 }, score: { type: Number, default: 0 } },
      },
      weeklyCodingActivity: [{ day: String, count: Number }],
      monthlyProgress: [{ month: String, solved: Number }],
      contestHistory: [{ contest: String, rating: Number, date: String }],
    },
  },
  { timestamps: true, collection: 'CodingProfiles' }
);

module.exports = mongoose.model('CodingProfile', codingProfileSchema);
