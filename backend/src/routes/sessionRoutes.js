const express = require('express');
const crypto = require('crypto');
const MentorSession = require('../models/MentorSession');
const SessionRegistration = require('../models/SessionRegistration');
const MentorProfile = require('../models/MentorProfile');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { authenticate, authorize, requireApprovedMentor } = require('../middleware/auth');
const { awardXpAndEvaluateBadges } = require('../utils/gamification');

const router = express.Router();

function isValidHttpUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatInvitationText(session, mentorName) {
  const baseUrl = process.env.APP_SHARE_BASE_URL || 'https://skillmint.app/session';
  const shareUrl = `${baseUrl}/${session.shareCode}`;
  const text = [
    'SkillMint Mentor Session',
    `Topic: ${session.title}`,
    `Mentor: ${mentorName}`,
    `Date: ${session.date}`,
    `Time: ${session.startTime} (${session.durationMinutes} mins)`,
    `Platform: ${session.meetingPlatform}`,
    'Join the session:',
    session.meetingUrl,
    `Session Invite Link: ${shareUrl}`,
    'Organized through SkillMint.',
  ].join('\n');
  return { shareUrl, invitationText: text };
}

// GET /api/sessions/mentors - Discover approved mentors
router.get('/mentors', authenticate, async (req, res, next) => {
  try {
    const profiles = await MentorProfile.find({ approvalStatus: 'approved' })
      .populate('userId', 'fullName email avatarInitials status')
      .lean();
    const mentors = profiles
      .filter((p) => p.userId && p.userId.status === 'active')
      .map((p) => ({
        id: p.userId._id,
        fullName: p.userId.fullName,
        avatarInitials: p.userId.avatarInitials,
        background: p.background,
        areasOfExpertise: p.areasOfExpertise,
        experienceYears: p.experienceYears,
        shortIntro: p.shortIntro,
        githubUrl: p.githubUrl,
        linkedinUrl: p.linkedinUrl,
        totalStudentsHelped: p.totalStudentsHelped,
      }));
    res.json({ success: true, mentors });
  } catch (err) {
    next(err);
  }
});

// GET /api/sessions - List sessions with participant counts and current student's registration status
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { status, domain } = req.query;
    const filter = {};
    if (status && status !== 'All') filter.status = status;
    if (domain && domain !== 'All') filter.domain = { $regex: domain, $options: 'i' };

    const [sessions, registrations] = await Promise.all([
      MentorSession.find(filter)
        .populate('mentorId', 'fullName avatarInitials')
        .sort({ date: 1, startTime: 1 })
        .lean(),
      SessionRegistration.find({ status: { $ne: 'cancelled' } })
        .populate('studentId', 'fullName email avatarInitials')
        .lean(),
    ]);

    const regsBySession = {};
    registrations.forEach((r) => {
      const sid = r.sessionId.toString();
      if (!regsBySession[sid]) regsBySession[sid] = [];
      regsBySession[sid].push(r);
    });

    const enriched = sessions.map((s) => {
      const list = regsBySession[s._id.toString()] || [];
      const isRegistered = list.some((r) => r.studentId && r.studentId._id.toString() === req.user._id.toString());
      const mentorName = s.mentorId?.fullName || 'SkillMint Mentor';
      const invite = formatInvitationText(s, mentorName);
      return {
        ...s,
        mentorName,
        registeredCount: list.length,
        isRegistered,
        isFull: list.length >= s.maxParticipants,
        ...invite,
      };
    });

    res.json({ success: true, sessions: enriched });
  } catch (err) {
    next(err);
  }
});

// GET /api/sessions/mentor/dashboard
router.get('/mentor/dashboard', authenticate, authorize('mentor'), async (req, res, next) => {
  try {
    const mentorId = req.user._id;
    const [profile, sessions] = await Promise.all([
      MentorProfile.findOne({ userId: mentorId }).lean(),
      MentorSession.find({ mentorId }).sort({ date: 1 }).lean(),
    ]);

    const sessionIds = sessions.map((s) => s._id);
    const registrations = await SessionRegistration.find({
      sessionId: { $in: sessionIds },
      status: { $ne: 'cancelled' },
    })
      .populate('studentId', 'fullName email avatarInitials')
      .lean();

    const regsBySession = {};
    const uniqueStudents = new Set();
    registrations.forEach((r) => {
      const sid = r.sessionId.toString();
      if (!regsBySession[sid]) regsBySession[sid] = [];
      regsBySession[sid].push({
        id: r._id,
        studentId: r.studentId?._id,
        fullName: r.studentId?.fullName || 'Student',
        email: r.studentId?.email || '',
        avatarInitials: r.studentId?.avatarInitials || 'ST',
        status: r.status,
      });
      if (r.studentId?._id) uniqueStudents.add(r.studentId._id.toString());
    });

    const enrichedSessions = sessions.map((s) => {
      const participants = regsBySession[s._id.toString()] || [];
      return {
        ...s,
        mentorName: req.user.fullName,
        registeredCount: participants.length,
        participants,
        ...formatInvitationText(s, req.user.fullName),
      };
    });

    res.json({
      success: true,
      mentorProfile: profile,
      stats: {
        totalStudentsHelped: Math.max(profile?.totalStudentsHelped || 0, uniqueStudents.size),
        upcomingSessions: sessions.filter((s) => s.status === 'upcoming').length,
        completedSessions: sessions.filter((s) => s.status === 'completed').length,
        totalRegistrations: registrations.length,
        areasOfExpertise: profile?.areasOfExpertise || [],
        approvalStatus: profile?.approvalStatus || 'pending',
      },
      sessions: enrichedSessions,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/sessions - Approved mentor creates a session
router.post('/', authenticate, requireApprovedMentor, async (req, res, next) => {
  try {
    const {
      title,
      description,
      domain,
      learningObjectives = [],
      date,
      startTime,
      durationMinutes = 60,
      maxParticipants = 30,
      meetingPlatform = 'Google Meet',
      meetingUrl,
    } = req.body;

    if (!title || !description || !domain || !date || !startTime || !meetingUrl) {
      return res.status(400).json({
        success: false,
        message: 'Title, description, domain, date, start time, and meeting URL are required.',
      });
    }

    if (!isValidHttpUrl(meetingUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid meeting URL starting with http:// or https://.',
      });
    }

    const objectives = Array.isArray(learningObjectives)
      ? learningObjectives
      : String(learningObjectives).split('\n').map((s) => s.trim()).filter(Boolean);

    const shareCode = crypto.randomBytes(4).toString('hex');
    const session = await MentorSession.create({
      mentorId: req.user._id,
      title: title.trim(),
      description: description.trim(),
      domain: domain.trim(),
      learningObjectives: objectives,
      date: date.trim(),
      startTime: startTime.trim(),
      durationMinutes: Number(durationMinutes),
      maxParticipants: Number(maxParticipants),
      meetingPlatform,
      meetingUrl: meetingUrl.trim(),
      isFreeVolunteer: true,
      shareCode,
    });

    const invite = formatInvitationText(session, req.user.fullName);
    res.status(201).json({
      success: true,
      session: {
        ...session.toObject(),
        mentorName: req.user.fullName,
        registeredCount: 0,
        participants: [],
        ...invite,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/sessions/:id - Mentor updates or completes own session
router.patch('/:id', authenticate, authorize('mentor', 'admin'), async (req, res, next) => {
  try {
    const session = await MentorSession.findById(req.params.id);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

    if (req.user.role !== 'admin' && session.mentorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only manage your own sessions.' });
    }

    const allowedFields = [
      'title',
      'description',
      'domain',
      'date',
      'startTime',
      'durationMinutes',
      'maxParticipants',
      'meetingPlatform',
      'meetingUrl',
      'status',
      'recordingOrNotesUrl',
    ];
    allowedFields.forEach((f) => {
      if (req.body[f] !== undefined) session[f] = req.body[f];
    });
    if (req.body.meetingUrl && !isValidHttpUrl(req.body.meetingUrl)) {
      return res.status(400).json({ success: false, message: 'Invalid meeting URL.' });
    }

    await session.save();
    res.json({ success: true, session });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/sessions/:id
router.delete('/:id', authenticate, authorize('mentor', 'admin'), async (req, res, next) => {
  try {
    const session = await MentorSession.findById(req.params.id);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

    if (req.user.role !== 'admin' && session.mentorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only delete your own sessions.' });
    }

    await Promise.all([
      SessionRegistration.deleteMany({ sessionId: session._id }),
      MentorSession.deleteOne({ _id: session._id }),
    ]);

    res.json({ success: true, message: 'Session deleted.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/sessions/:id/register - Student registers (prevents duplicates & enforces participant limits)
router.post('/:id/register', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const session = await MentorSession.findById(req.params.id);
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });
    if (session.status !== 'upcoming') {
      return res.status(400).json({ success: false, message: 'Registration is closed for this session.' });
    }

    const existing = await SessionRegistration.findOne({ sessionId: session._id, studentId: req.user._id });
    if (existing && existing.status !== 'cancelled') {
      return res.status(409).json({ success: false, message: 'You are already registered for this session.' });
    }

    const activeCount = await SessionRegistration.countDocuments({
      sessionId: session._id,
      status: { $ne: 'cancelled' },
    });
    if (activeCount >= session.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'This session has reached its maximum participant capacity.',
      });
    }

    if (existing) {
      existing.status = 'registered';
      await existing.save();
    } else {
      await SessionRegistration.create({ sessionId: session._id, studentId: req.user._id, status: 'registered' });
    }

    await MentorProfile.findOneAndUpdate(
      { userId: session.mentorId },
      { $inc: { totalStudentsHelped: 1 } }
    );
    await Notification.create({
      userId: req.user._id,
      title: 'Session Registered',
      message: `You registered for "${session.title}" on ${session.date} at ${session.startTime}.`,
      category: 'session',
    });
    await awardXpAndEvaluateBadges(req.user._id, 30, 0);

    res.status(201).json({
      success: true,
      message: 'Registered for session successfully.',
      registeredCount: activeCount + 1,
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/sessions/:id/register - Student cancels registration
router.delete('/:id/register', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const reg = await SessionRegistration.findOne({ sessionId: req.params.id, studentId: req.user._id });
    if (!reg || reg.status === 'cancelled') {
      return res.status(404).json({ success: false, message: 'Active registration not found.' });
    }
    reg.status = 'cancelled';
    await reg.save();

    const activeCount = await SessionRegistration.countDocuments({
      sessionId: req.params.id,
      status: { $ne: 'cancelled' },
    });

    res.json({ success: true, message: 'Registration cancelled.', registeredCount: activeCount });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
