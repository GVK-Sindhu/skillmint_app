const express = require('express');
const CodingProfile = require('../models/CodingProfile');
const Achievement = require('../models/Achievement');
const Project = require('../models/Project');
const StudentProfile = require('../models/StudentProfile');
const LearningTrack = require('../models/LearningTrack');
const LearningModule = require('../models/LearningModule');
const LearningProgress = require('../models/LearningProgress');
const { authenticate, authorize } = require('../middleware/auth');
const { fetchGitHubPublicProfile, tryFetchCodolioPublicProfile } = require('../utils/integrations');
const { awardXpAndEvaluateBadges } = require('../utils/gamification');

const router = express.Router();

// GET /api/insights
router.get('/', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const studentId = req.user._id;
    let [codingProfile, achievements, projects, studentProfile, tracks, modules, progressList] =
      await Promise.all([
        CodingProfile.findOne({ studentId }).lean(),
        Achievement.find({ studentId }).sort({ createdAt: -1 }).lean(),
        Project.find({ studentId }).sort({ createdAt: -1 }).lean(),
        StudentProfile.findOne({ userId: studentId }).lean(),
        LearningTrack.find().lean(),
        LearningModule.find().lean(),
        LearningProgress.find({ studentId }).lean(),
      ]);

    if (!codingProfile) {
      codingProfile = await CodingProfile.create({
        studentId,
        dataSourceMode: 'manual_entry',
        codolioSyncNote: 'No coding profile connected yet.',
      });
    }

    // Build Skill Gap Analysis (clearly separating verified assessment results vs calculated recommendations)
    const modCountByTrack = {};
    modules.forEach((m) => {
      const tid = m.trackId.toString();
      modCountByTrack[tid] = (modCountByTrack[tid] || 0) + 1;
    });

    const progByTrack = {};
    let verifiedQuizzesPassed = 0;
    progressList.forEach((p) => {
      progByTrack[p.trackId.toString()] = (p.completedModuleIds || []).length;
      verifiedQuizzesPassed += (p.quizScores || []).filter((q) => q.passed).length;
    });

    const strengths = [];
    const needsImprovement = [];
    const recommendedPaths = [];

    tracks.forEach((t) => {
      const total = modCountByTrack[t._id.toString()] || 0;
      const done = progByTrack[t._id.toString()] || 0;
      const pct = total ? Math.round((done / total) * 100) : 0;
      if (pct >= 50) {
        strengths.push(`${t.title} (${pct}% track completed)`);
      } else {
        const isInterest = (studentProfile?.technicalInterests || []).some(
          (i) => t.title.toLowerCase().includes(i.toLowerCase()) || t.category.toLowerCase().includes(i.toLowerCase())
        );
        if (isInterest || pct > 0) {
          needsImprovement.push(`${t.title} (${pct}% completed)`);
          recommendedPaths.push({ id: t._id, title: t.title, category: t.category, progressPercentage: pct });
        }
      }
    });

    const stats = codingProfile.stats || {};
    if ((stats.hardSolved || 0) < 15) {
      needsImprovement.push('Advanced Problem Solving (Hard DSA problems < 15)');
    }
    if ((projects || []).length < 2) {
      needsImprovement.push('Portfolio Depth (Add at least 2 deployed projects)');
    }

    const skillGapAnalysis = {
      isCalculatedRecommendation: true,
      disclaimer:
        verifiedQuizzesPassed > 0
          ? `Combines ${verifiedQuizzesPassed} verified module quiz score(s) with calculated track progress and coding profile metrics.`
          : 'Calculated from your declared interests, track completion, and coding stats (no verified module quizzes passed yet).',
      verifiedAssessmentsCount: verifiedQuizzesPassed,
      strengths: strengths.length ? strengths : ['Getting started — complete modules to establish strengths'],
      needsImprovement: needsImprovement.length ? needsImprovement : ['Keep practicing Hard-level problems'],
      recommendedPaths: recommendedPaths.slice(0, 4),
      suggestedCodingPractice: [
        'Solve 3 Medium array/graph problems per week',
        'Participate in 1 timed weekly contest (LeetCode/Codeforces)',
        'Practice 2 SQL/System Design prompts',
      ],
      suggestedProjects: [
        'Full-stack Student Portfolio with GitHub API sync',
        'Offline-first React Native Task & Habit Tracker',
        'REST API Rate Limiter & Analytics Dashboard',
      ],
    };

    res.json({
      success: true,
      codingProfile,
      achievements,
      projects,
      skillGapAnalysis,
      shareSummary: {
        studentName: req.user.fullName,
        college: studentProfile?.collegeName || '',
        branch: studentProfile?.branch || '',
        xp: studentProfile?.xp || 0,
        badgesCount: (studentProfile?.badges || []).length,
        projectsCount: projects.length,
        achievementsCount: achievements.length,
        totalProblemsSolved: stats.totalProblemsSolved || 0,
        shareUrl: `https://skillmint.app/portfolio/${req.user._id}`,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/insights/profiles
router.put('/profiles', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const {
      githubUsername,
      leetcodeUsername,
      codechefUsername,
      codeforcesUsername,
      gfgUsername,
      codolioProfileUrl,
      codolioUsername,
      manualStats,
      useDemoInsights,
    } = req.body;

    let profile = await CodingProfile.findOne({ studentId: req.user._id });
    if (!profile) profile = new CodingProfile({ studentId: req.user._id });

    if (githubUsername !== undefined) profile.githubUsername = githubUsername.trim();
    if (leetcodeUsername !== undefined) profile.leetcodeUsername = leetcodeUsername.trim();
    if (codechefUsername !== undefined) profile.codechefUsername = codechefUsername.trim();
    if (codeforcesUsername !== undefined) profile.codeforcesUsername = codeforcesUsername.trim();
    if (gfgUsername !== undefined) profile.gfgUsername = gfgUsername.trim();
    if (codolioProfileUrl !== undefined) profile.codolioProfileUrl = codolioProfileUrl.trim();
    if (codolioUsername !== undefined) profile.codolioUsername = codolioUsername.trim();

    if (useDemoInsights === true) {
      profile.dataSourceMode = 'demo_insights';
      profile.codolioSyncNote = 'Demo Insights Mode enabled (simulated sample coding metrics).';
      profile.stats = {
        totalProblemsSolved: 312,
        easySolved: 145,
        mediumSolved: 132,
        hardSolved: 35,
        currentStreak: 14,
        platforms: {
          leetcode: { solved: 185, rating: 1712 },
          codechef: { solved: 54, rating: 1620 },
          codeforces: { solved: 38, rating: 1345 },
          gfg: { solved: 35, score: 420 },
        },
        weeklyCodingActivity: [
          { day: 'Mon', count: 4 },
          { day: 'Tue', count: 6 },
          { day: 'Wed', count: 3 },
          { day: 'Thu', count: 7 },
          { day: 'Fri', count: 5 },
          { day: 'Sat', count: 8 },
          { day: 'Sun', count: 4 },
        ],
        monthlyProgress: [
          { month: 'Jul', solved: 38 },
          { month: 'Aug', solved: 52 },
          { month: 'Sep', solved: 61 },
          { month: 'Oct', solved: 74 },
          { month: 'Nov', solved: 87 },
        ],
        contestHistory: [
          { contest: 'Weekly 418', rating: 1640, date: '2026-10-05' },
          { contest: 'Biweekly 141', rating: 1678, date: '2026-10-19' },
          { contest: 'Weekly 421', rating: 1712, date: '2026-11-09' },
        ],
      };
    } else if (manualStats && typeof manualStats === 'object') {
      const easy = Number(manualStats.easySolved || 0);
      const medium = Number(manualStats.mediumSolved || 0);
      const hard = Number(manualStats.hardSolved || 0);
      const total = Number(manualStats.totalProblemsSolved || easy + medium + hard);
      profile.dataSourceMode = 'manual_entry';
      profile.codolioSyncNote = 'Manually entered coding statistics.';
      profile.stats.totalProblemsSolved = total;
      profile.stats.easySolved = easy;
      profile.stats.mediumSolved = medium;
      profile.stats.hardSolved = hard;
      if (manualStats.leetcodeSolved !== undefined) {
        profile.stats.platforms.leetcode.solved = Number(manualStats.leetcodeSolved || 0);
      }
      if (manualStats.leetcodeRating !== undefined) {
        profile.stats.platforms.leetcode.rating = Number(manualStats.leetcodeRating || 0);
      }
      if (manualStats.codechefRating !== undefined) {
        profile.stats.platforms.codechef.rating = Number(manualStats.codechefRating || 0);
      }
      if (manualStats.codeforcesRating !== undefined) {
        profile.stats.platforms.codeforces.rating = Number(manualStats.codeforcesRating || 0);
      }
      if (manualStats.gfgSolved !== undefined) {
        profile.stats.platforms.gfg.solved = Number(manualStats.gfgSolved || 0);
      }
    }

    await profile.save();
    res.json({ success: true, codingProfile: profile });
  } catch (err) {
    next(err);
  }
});

// POST /api/insights/sync-github
router.post('/sync-github', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const profile = await CodingProfile.findOne({ studentId: req.user._id });
    const username = req.body.username || profile?.githubUsername;
    if (!username) {
      return res.status(400).json({ success: false, message: 'Please enter a GitHub username first.' });
    }

    try {
      const githubStats = await fetchGitHubPublicProfile(username);
      const updated = await CodingProfile.findOneAndUpdate(
        { studentId: req.user._id },
        { $set: { githubUsername: username.trim(), githubStats } },
        { new: true, upsert: true }
      );
      return res.json({
        success: true,
        message: `Synced live public GitHub data for @${username.trim()}.`,
        codingProfile: updated,
      });
    } catch (apiErr) {
      const status = apiErr.response?.status;
      return res.status(status === 404 ? 404 : 502).json({
        success: false,
        message:
          status === 404
            ? `GitHub user "${username}" not found.`
            : 'Could not fetch live GitHub data (network offline or rate limit reached).',
      });
    }
  } catch (err) {
    next(err);
  }
});

// POST /api/insights/sync-codolio
router.post('/sync-codolio', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const profile = await CodingProfile.findOne({ studentId: req.user._id });
    const target = req.body.codolioInput || profile?.codolioProfileUrl || profile?.codolioUsername;

    const result = await tryFetchCodolioPublicProfile(target);
    if (!result.supported) {
      if (profile) {
        profile.codolioSyncNote = result.reason;
        profile.lastCodolioSyncAt = new Date();
        await profile.save();
      }
      return res.json({
        success: true,
        liveIntegrationSupported: false,
        message: result.reason,
        codingProfile: profile,
      });
    }

    // If Codolio ever returns live verified fields, map only existing numeric fields
    const d = result.data;
    if (profile) {
      profile.codolioUsername = result.userKey;
      profile.dataSourceMode = 'live_public_api';
      profile.codolioSyncNote = `Synced public Codolio profile (${result.userKey}).`;
      profile.lastCodolioSyncAt = new Date();
      if (typeof d.totalQuestions === 'number') {
        profile.stats.totalProblemsSolved = d.totalQuestions;
      }
      await profile.save();
    }

    res.json({
      success: true,
      liveIntegrationSupported: true,
      message: `Retrieved public Codolio profile data for ${result.userKey}.`,
      codingProfile: profile,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/insights/achievements
router.post('/achievements', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const { category, title, issuerOrEvent, dateLabel, description, credentialUrl } = req.body;
    if (!category || !title) {
      return res.status(400).json({ success: false, message: 'Category and title are required.' });
    }
    const achievement = await Achievement.create({
      studentId: req.user._id,
      category,
      title: title.trim(),
      issuerOrEvent: issuerOrEvent || '',
      dateLabel: dateLabel || '',
      description: description || '',
      credentialUrl: credentialUrl || '',
    });
    await awardXpAndEvaluateBadges(req.user._id, 30, 0);
    res.status(201).json({ success: true, achievement });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/insights/achievements/:id
router.delete('/achievements/:id', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const deleted = await Achievement.findOneAndDelete({ _id: req.params.id, studentId: req.user._id });
    if (!deleted) return res.status(404).json({ success: false, message: 'Achievement not found.' });
    res.json({ success: true, message: 'Achievement removed.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/insights/projects
router.get('/projects', authenticate, async (req, res, next) => {
  try {
    const filter = req.query.mine === 'true' ? { studentId: req.user._id } : {};
    const projects = await Project.find(filter)
      .populate('studentId', 'fullName avatarInitials')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, projects });
  } catch (err) {
    next(err);
  }
});

// POST /api/insights/projects
router.post('/projects', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const { title, description, technologies = [], githubUrl = '', demoUrl = '', screenshotUrl = '', highlights = '' } =
      req.body;
    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Project title and description are required.' });
    }
    const techList = Array.isArray(technologies)
      ? technologies
      : String(technologies).split(',').map((s) => s.trim()).filter(Boolean);

    const project = await Project.create({
      studentId: req.user._id,
      title: title.trim(),
      description: description.trim(),
      technologies: techList,
      githubUrl,
      demoUrl,
      screenshotUrl,
      highlights,
    });

    await awardXpAndEvaluateBadges(req.user._id, 60, 0);
    res.status(201).json({ success: true, project });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
