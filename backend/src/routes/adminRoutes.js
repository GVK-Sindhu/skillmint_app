const express = require('express');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const MentorProfile = require('../models/MentorProfile');
const LearningTrack = require('../models/LearningTrack');
const LearningModule = require('../models/LearningModule');
const LearningProgress = require('../models/LearningProgress');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const MentorSession = require('../models/MentorSession');
const SessionRegistration = require('../models/SessionRegistration');
const CommunityPost = require('../models/CommunityPost');
const Notification = require('../models/Notification');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

// All admin routes strictly enforce Admin role on backend
router.use(authenticate, authorize('admin'));

// GET /api/admin/overview
router.get('/overview', async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalMentors,
      approvedMentors,
      pendingMentors,
      totalSessions,
      publishedOpportunities,
      learningTracks,
      totalRegistrations,
      totalApplications,
      flaggedPosts,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'mentor' }),
      MentorProfile.countDocuments({ approvalStatus: 'approved' }),
      MentorProfile.countDocuments({ approvalStatus: 'pending' }),
      MentorSession.countDocuments(),
      Opportunity.countDocuments(),
      LearningTrack.countDocuments(),
      SessionRegistration.countDocuments({ status: { $ne: 'cancelled' } }),
      Application.countDocuments(),
      CommunityPost.countDocuments({ moderationStatus: 'flagged' }),
    ]);

    const tracks = await LearningTrack.find().lean();
    const progressDocs = await LearningProgress.find().lean();
    const trackEngagement = tracks.map((t) => ({
      title: t.title,
      learners: progressDocs.filter((p) => p.trackId.toString() === t._id.toString()).length,
    }));

    const opportunities = await Opportunity.find().lean();
    const oppTypeStats = {};
    opportunities.forEach((o) => {
      oppTypeStats[o.type] = (oppTypeStats[o.type] || 0) + 1;
    });

    res.json({
      success: true,
      overview: {
        totalStudents,
        totalMentors,
        activeMentors: approvedMentors,
        pendingMentors,
        totalSessions,
        publishedOpportunities,
        learningTracks,
        studentEngagement: {
          sessionRegistrations: totalRegistrations,
          applicationsSubmitted: totalApplications,
          activeLearners: new Set(progressDocs.map((p) => p.studentId.toString())).size,
        },
        flaggedPosts,
      },
      analytics: {
        popularTracks: trackEngagement.sort((a, b) => b.learners - a.learners).slice(0, 6),
        opportunityBreakdown: Object.entries(oppTypeStats).map(([type, count]) => ({ type, count })),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const [users, studentProfiles, mentorProfiles] = await Promise.all([
      User.find().select('-passwordHash').sort({ createdAt: -1 }).lean(),
      StudentProfile.find().lean(),
      MentorProfile.find().lean(),
    ]);

    const sMap = {};
    studentProfiles.forEach((p) => { sMap[p.userId.toString()] = p; });
    const mMap = {};
    mentorProfiles.forEach((p) => { mMap[p.userId.toString()] = p; });

    const students = [];
    const mentors = [];
    users.forEach((u) => {
      if (u.role === 'student') {
        students.push({ ...u, profile: sMap[u._id.toString()] || null });
      } else if (u.role === 'mentor') {
        mentors.push({ ...u, profile: mMap[u._id.toString()] || null });
      }
    });

    res.json({ success: true, students, mentors });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/mentors/:userId/approval
router.patch('/mentors/:userId/approval', async (req, res, next) => {
  try {
    const { approvalStatus, approvalNotes = '' } = req.body;
    if (!['approved', 'rejected', 'pending'].includes(approvalStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid approvalStatus.' });
    }
    const profile = await MentorProfile.findOneAndUpdate(
      { userId: req.params.userId },
      { $set: { approvalStatus, approvalNotes } },
      { new: true }
    );
    if (!profile) return res.status(404).json({ success: false, message: 'Mentor profile not found.' });

    await Notification.create({
      userId: req.params.userId,
      title: `Mentor Application ${approvalStatus.toUpperCase()}`,
      message:
        approvalStatus === 'approved'
          ? 'Congratulations! Your mentor account is approved and you can now create public sessions.'
          : `Your mentor application status was updated to ${approvalStatus}.`,
      category: 'system',
    });

    res.json({ success: true, profile });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:userId/status
router.patch('/users/:userId/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid account status.' });
    }
    if (req.params.userId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot suspend your own admin account.' });
    }
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: { status } },
      { new: true }
    ).select('-passwordHash');
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/tracks
router.post('/tracks', async (req, res, next) => {
  try {
    const { title, category, description, difficulty = 'Beginner', estimatedDuration = '4 weeks', prerequisites = [] } =
      req.body;
    if (!title || !category || !description) {
      return res.status(400).json({ success: false, message: 'Title, category, and description are required.' });
    }
    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const track = await LearningTrack.create({
      title: title.trim(),
      slug,
      category: category.trim(),
      description: description.trim(),
      difficulty,
      estimatedDuration,
      prerequisites: Array.isArray(prerequisites) ? prerequisites : [],
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, track });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/tracks/:id
router.delete('/tracks/:id', async (req, res, next) => {
  try {
    await Promise.all([
      LearningModule.deleteMany({ trackId: req.params.id }),
      LearningTrack.findByIdAndDelete(req.params.id),
    ]);
    res.json({ success: true, message: 'Learning track removed.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/opportunities
router.post('/opportunities', async (req, res, next) => {
  try {
    const {
      title,
      organization,
      type = 'Internships',
      domain = 'Software Engineering',
      workMode = 'Remote',
      location = 'Remote',
      deadline,
      stipendOrPackage = 'Competitive',
      requiredSkills = [],
      description = '',
      applyUrl = 'https://example.com/opportunity',
      theme = '',
      teamSize = '',
      isDemoData = false,
    } = req.body;

    if (!title || !organization || !deadline) {
      return res.status(400).json({ success: false, message: 'Title, organization, and deadline are required.' });
    }

    const opp = await Opportunity.create({
      title: title.trim(),
      organization: organization.trim(),
      logoText: organization.trim().slice(0, 2).toUpperCase(),
      type,
      domain,
      workMode,
      location,
      deadline,
      stipendOrPackage,
      requiredSkills: Array.isArray(requiredSkills)
        ? requiredSkills
        : String(requiredSkills).split(',').map((s) => s.trim()).filter(Boolean),
      description,
      applyUrl,
      theme,
      teamSize,
      isDemoData,
      createdBy: req.user._id,
    });

    res.status(201).json({ success: true, opportunity: opp });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/opportunities/:id
router.delete('/opportunities/:id', async (req, res, next) => {
  try {
    await Opportunity.findByIdAndDelete(req.params.id);
    await Application.deleteMany({ opportunityId: req.params.id });
    res.json({ success: true, message: 'Opportunity removed.' });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/reports
router.get('/reports', async (req, res, next) => {
  try {
    const posts = await CommunityPost.find({
      $or: [{ moderationStatus: 'flagged' }, { 'reports.0': { $exists: true } }],
    })
      .populate('authorId', 'fullName email role')
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ success: true, reportedPosts: posts });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/community/:postId/moderate
router.patch('/community/:postId/moderate', async (req, res, next) => {
  try {
    const { moderationStatus } = req.body;
    if (!['visible', 'flagged', 'hidden'].includes(moderationStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid moderationStatus.' });
    }
    const post = await CommunityPost.findByIdAndUpdate(
      req.params.postId,
      { $set: { moderationStatus } },
      { new: true }
    );
    if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });
    res.json({ success: true, post });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
