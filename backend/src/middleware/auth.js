const jwt = require('jsonwebtoken');
const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');

/**
 * Verifies Bearer JWT token, ensures user exists and is active (not suspended).
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication token required.' });
    }
    const token = authHeader.slice(7).trim();
    const secret = process.env.JWT_SECRET || 'skillmint_dev_jwt_secret_change_in_production';
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid session. User not found.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ success: false, message: 'Your account has been suspended by an administrator.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Session expired or invalid token.' });
  }
}

/**
 * Enforces role-based access control on backend routes.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}.`,
      });
    }
    next();
  };
}

/**
 * Ensures mentor accounts are admin-approved before creating public sessions.
 */
async function requireApprovedMentor(req, res, next) {
  if (req.user.role === 'admin') return next();
  if (req.user.role !== 'mentor') {
    return res.status(403).json({ success: false, message: 'Only mentors can perform this action.' });
  }
  const profile = await MentorProfile.findOne({ userId: req.user._id });
  if (!profile || profile.approvalStatus !== 'approved') {
    return res.status(403).json({
      success: false,
      message: 'Your mentor application is pending admin approval before creating public sessions.',
      approvalStatus: profile ? profile.approvalStatus : 'pending',
    });
  }
  req.mentorProfile = profile;
  next();
}

module.exports = { authenticate, authorize, requireApprovedMentor };
