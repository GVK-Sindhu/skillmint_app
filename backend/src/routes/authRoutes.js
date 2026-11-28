const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const MentorProfile = require('../models/MentorProfile');
const CodingProfile = require('../models/CodingProfile');
const Notification = require('../models/Notification');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
  const secret = process.env.JWT_SECRET || 'skillmint_dev_jwt_secret_change_in_production';
  return jwt.sign(
    { id: user._id.toString(), role: user.role, email: user.email },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

async function buildUserResponse(user) {
  let profile = null;
  if (user.role === 'student') {
    profile = await StudentProfile.findOne({ userId: user._id });
  } else if (user.role === 'mentor') {
    profile = await MentorProfile.findOne({ userId: user._id });
  }
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    status: user.status,
    avatarInitials: user.avatarInitials || getInitials(user.fullName),
    isDemoAccount: user.isDemoAccount,
    profile,
  };
}

// POST /api/auth/register/student
router.post('/register/student', async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      password,
      collegeName,
      branch,
      graduationYear,
      currentYear,
      technicalInterests = [],
      codingLinks = {},
    } = req.body;

    if (!fullName || !email || !password || !collegeName || !branch || !graduationYear || !currentYear) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all required student registration fields.',
      });
    }
    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.',
      });
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: 'student',
      avatarInitials: getInitials(fullName),
    });

    const interests = Array.isArray(technicalInterests)
      ? technicalInterests
      : String(technicalInterests || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    await StudentProfile.create({
      userId: user._id,
      collegeName: collegeName.trim(),
      branch: branch.trim(),
      graduationYear: Number(graduationYear),
      currentYear: String(currentYear).trim(),
      technicalInterests: interests.length ? interests : ['React Native', 'DSA'],
      codingLinks: {
        github: codingLinks.github || '',
        leetcode: codingLinks.leetcode || '',
        codolio: codingLinks.codolio || '',
        linkedin: codingLinks.linkedin || '',
      },
      xp: 50,
      streakDays: 1,
      learningHours: 0,
      weeklyActivity: [
        { day: 'Mon', hours: 0.5, problemsSolved: 1, tasksCompleted: 1 },
        { day: 'Tue', hours: 0, problemsSolved: 0, tasksCompleted: 0 },
        { day: 'Wed', hours: 0, problemsSolved: 0, tasksCompleted: 0 },
        { day: 'Thu', hours: 0, problemsSolved: 0, tasksCompleted: 0 },
        { day: 'Fri', hours: 0, problemsSolved: 0, tasksCompleted: 0 },
        { day: 'Sat', hours: 0, problemsSolved: 0, tasksCompleted: 0 },
        { day: 'Sun', hours: 0, problemsSolved: 0, tasksCompleted: 0 },
      ],
    });

    await CodingProfile.create({
      studentId: user._id,
      githubUsername: codingLinks.github || '',
      leetcodeUsername: codingLinks.leetcode || '',
      codolioProfileUrl: codingLinks.codolio || '',
      dataSourceMode: 'manual_entry',
      codolioSyncNote: 'Connect your usernames or enable Demo Insights Mode to preview analytics.',
    });

    await Notification.create({
      userId: user._id,
      title: 'Welcome to SkillMint!',
      message: 'Start your first Learning Track or explore upcoming Mentor Sessions.',
      category: 'system',
    });

    const token = signToken(user);
    const userPayload = await buildUserResponse(user);
    res.status(201).json({ success: true, token, user: userPayload });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/register/mentor
router.post('/register/mentor', async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      password,
      background,
      areasOfExpertise = [],
      experienceYears,
      shortIntro,
      githubUrl = '',
      linkedinUrl = '',
    } = req.body;

    if (!fullName || !email || !password || !background || !experienceYears || !shortIntro) {
      return res.status(400).json({
        success: false,
        message: 'Please complete all required mentor registration fields.',
      });
    }
    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.',
      });
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: 'mentor',
      avatarInitials: getInitials(fullName),
    });

    const expertise = Array.isArray(areasOfExpertise)
      ? areasOfExpertise
      : String(areasOfExpertise || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    await MentorProfile.create({
      userId: user._id,
      background: background.trim(),
      areasOfExpertise: expertise.length ? expertise : ['DSA', 'Web Development'],
      experienceYears: String(experienceYears).trim(),
      shortIntro: shortIntro.trim(),
      githubUrl,
      linkedinUrl,
      approvalStatus: 'pending',
    });

    await Notification.create({
      userId: user._id,
      title: 'Mentor Application Received',
      message: 'Your mentor profile is pending Admin approval before you can publish public sessions.',
      category: 'system',
    });

    const token = signToken(user);
    const userPayload = await buildUserResponse(user);
    res.status(201).json({
      success: true,
      token,
      user: userPayload,
      message: 'Mentor account created. Admin approval is required before creating public sessions.',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'This account is suspended. Please contact SkillMint support.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);
    const userPayload = await buildUserResponse(user);
    res.json({ success: true, token, user: userPayload });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email || !String(email).includes('@')) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    // Always respond cleanly without leaking account existence or claiming email was sent if SMTP isn't configured
    res.json({
      success: true,
      emailServiceConfigured: false,
      message:
        'Password reset request recorded. Note: Automated SMTP email delivery is not configured in this local demo environment—please contact your administrator or use the seeded demo credentials.',
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const userPayload = await buildUserResponse(req.user);
    res.json({ success: true, user: userPayload });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const { fullName } = req.body;
    if (fullName && fullName.trim()) {
      req.user.fullName = fullName.trim();
      req.user.avatarInitials = getInitials(fullName);
      await req.user.save();
    }

    if (req.user.role === 'student') {
      const { collegeName, branch, graduationYear, currentYear, technicalInterests, bio, codingLinks } = req.body;
      const update = {};
      if (collegeName) update.collegeName = collegeName.trim();
      if (branch) update.branch = branch.trim();
      if (graduationYear) update.graduationYear = Number(graduationYear);
      if (currentYear) update.currentYear = String(currentYear).trim();
      if (typeof bio === 'string') update.bio = bio;
      if (Array.isArray(technicalInterests)) update.technicalInterests = technicalInterests;
      if (codingLinks && typeof codingLinks === 'object') update.codingLinks = codingLinks;
      await StudentProfile.findOneAndUpdate({ userId: req.user._id }, { $set: update });
    } else if (req.user.role === 'mentor') {
      const { background, areasOfExpertise, experienceYears, shortIntro, githubUrl, linkedinUrl } = req.body;
      const update = {};
      if (background) update.background = background;
      if (Array.isArray(areasOfExpertise)) update.areasOfExpertise = areasOfExpertise;
      if (experienceYears) update.experienceYears = experienceYears;
      if (shortIntro) update.shortIntro = shortIntro;
      if (typeof githubUrl === 'string') update.githubUrl = githubUrl;
      if (typeof linkedinUrl === 'string') update.linkedinUrl = linkedinUrl;
      await MentorProfile.findOneAndUpdate({ userId: req.user._id }, { $set: update });
    }

    const userPayload = await buildUserResponse(req.user);
    res.json({ success: true, user: userPayload });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
