const express = require('express');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const StudentProfile = require('../models/StudentProfile');
const { authenticate, authorize } = require('../middleware/auth');
const { awardXpAndEvaluateBadges } = require('../utils/gamification');

const router = express.Router();

// GET /api/opportunities
router.get('/', authenticate, async (req, res, next) => {
  try {
    const {
      type,
      domain,
      workMode,
      experienceLevel,
      graduationYear,
      deadlineBefore,
      search,
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};
    if (type && type !== 'All') filter.type = type;
    if (domain && domain !== 'All') filter.domain = { $regex: domain, $options: 'i' };
    if (workMode && workMode !== 'All') filter.workMode = workMode;
    if (experienceLevel && experienceLevel !== 'All') filter.experienceLevel = experienceLevel;
    if (graduationYear && graduationYear !== 'All') filter.graduationYears = Number(graduationYear);
    if (deadlineBefore) filter.deadline = { $lte: deadlineBefore };
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { organization: { $regex: search, $options: 'i' } },
        { requiredSkills: { $elemMatch: { $regex: search, $options: 'i' } } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [opportunities, total, profile, applications] = await Promise.all([
      Opportunity.find(filter).sort({ deadline: 1, createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      Opportunity.countDocuments(filter),
      req.user.role === 'student' ? StudentProfile.findOne({ userId: req.user._id }).lean() : Promise.resolve(null),
      req.user.role === 'student' ? Application.find({ studentId: req.user._id }).lean() : Promise.resolve([]),
    ]);

    const bookmarkSet = new Set((profile?.bookmarkedOpportunityIds || []).map((id) => id.toString()));
    const appMap = {};
    applications.forEach((a) => {
      appMap[a.opportunityId.toString()] = a;
    });

    const enriched = opportunities.map((o) => ({
      ...o,
      isBookmarked: bookmarkSet.has(o._id.toString()),
      application: appMap[o._id.toString()] || null,
    }));

    res.json({
      success: true,
      total,
      page: Number(page),
      opportunities: enriched,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/opportunities/:id/bookmark
router.post('/:id/bookmark', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const opp = await Opportunity.findById(req.params.id);
    if (!opp) return res.status(404).json({ success: false, message: 'Opportunity not found.' });

    const profile = await StudentProfile.findOne({ userId: req.user._id });
    if (!profile) return res.status(404).json({ success: false, message: 'Student profile not found.' });

    const idx = profile.bookmarkedOpportunityIds.findIndex((id) => id.toString() === opp._id.toString());
    let isBookmarked = false;
    if (idx >= 0) {
      profile.bookmarkedOpportunityIds.splice(idx, 1);
    } else {
      profile.bookmarkedOpportunityIds.push(opp._id);
      isBookmarked = true;
    }
    await profile.save();

    res.json({ success: true, isBookmarked });
  } catch (err) {
    next(err);
  }
});

// GET /api/opportunities/applications/my
router.get('/applications/my', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const applications = await Application.find({ studentId: req.user._id })
      .populate('opportunityId')
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ success: true, applications: applications.filter((a) => a.opportunityId) });
  } catch (err) {
    next(err);
  }
});

// POST /api/opportunities/:id/application
router.post('/:id/application', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const opp = await Opportunity.findById(req.params.id);
    if (!opp) return res.status(404).json({ success: false, message: 'Opportunity not found.' });

    const { status = 'Interested', appliedDate = '', notes = '' } = req.body;
    const validStatuses = ['Interested', 'Saved', 'Applied', 'Assessment', 'Interview', 'Selected', 'Rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid application status.' });
    }

    const existing = await Application.findOne({ studentId: req.user._id, opportunityId: opp._id });
    let application;
    let xpDelta = 0;

    if (existing) {
      const wasApplied = existing.status === 'Applied';
      existing.status = status;
      if (appliedDate !== undefined) existing.appliedDate = appliedDate;
      if (notes !== undefined) existing.notes = notes;
      application = await existing.save();
      if (!wasApplied && status === 'Applied') xpDelta = 25;
    } else {
      application = await Application.create({
        studentId: req.user._id,
        opportunityId: opp._id,
        status,
        appliedDate: appliedDate || (status === 'Applied' ? new Date().toISOString().slice(0, 10) : ''),
        notes,
      });
      xpDelta = status === 'Applied' ? 25 : 5;
    }

    await awardXpAndEvaluateBadges(req.user._id, xpDelta, 0);
    const populated = await Application.findById(application._id).populate('opportunityId');
    res.json({ success: true, application: populated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
