const StudentProfile = require('../models/StudentProfile');
const LearningProgress = require('../models/LearningProgress');
const SessionRegistration = require('../models/SessionRegistration');
const Project = require('../models/Project');
const Application = require('../models/Application');

const BADGE_CATALOG = [
  {
    id: 'consistent-learner',
    name: 'Consistent Learner',
    description: 'Maintained a 5+ day learning streak',
    icon: 'flame',
    check: ({ profile }) => (profile.streakDays || 0) >= 5,
  },
  {
    id: 'coding-explorer',
    name: 'Coding Explorer',
    description: 'Completed 3 or more structured learning modules',
    icon: 'compass',
    check: ({ completedModulesCount }) => completedModulesCount >= 3,
  },
  {
    id: 'project-builder',
    name: 'Project Builder',
    description: 'Published at least 1 real project in Project Showcase',
    icon: 'construct',
    check: ({ projectCount }) => projectCount >= 1,
  },
  {
    id: 'hackathon-participant',
    name: 'Hackathon Participant',
    description: 'Tracked or applied to at least 1 Hackathon',
    icon: 'trophy',
    check: ({ hackathonCount }) => hackathonCount >= 1,
  },
  {
    id: 'mentor-supported',
    name: 'Mentor Supported',
    description: 'Registered for or attended a mentor session',
    icon: 'people',
    check: ({ sessionCount }) => sessionCount >= 1,
  },
  {
    id: 'opportunity-ready',
    name: 'Opportunity Ready',
    description: 'Submitted at least 1 internship/job application',
    icon: 'briefcase',
    check: ({ appliedCount }) => appliedCount >= 1,
  },
];

async function awardXpAndEvaluateBadges(studentId, xpDelta = 0, extraHours = 0) {
  const profile = await StudentProfile.findOne({ userId: studentId });
  if (!profile) return null;

  if (xpDelta > 0) profile.xp = (profile.xp || 0) + xpDelta;
  if (extraHours > 0) profile.learningHours = Number(((profile.learningHours || 0) + extraHours).toFixed(1));

  const [progressDocs, projectCount, sessionCount, applications] = await Promise.all([
    LearningProgress.find({ studentId }),
    Project.countDocuments({ studentId }),
    SessionRegistration.countDocuments({ studentId, status: { $ne: 'cancelled' } }),
    Application.find({ studentId }).populate('opportunityId', 'type'),
  ]);

  const completedModulesCount = progressDocs.reduce(
    (sum, p) => sum + (p.completedModuleIds ? p.completedModuleIds.length : 0),
    0
  );
  const hackathonCount = applications.filter(
    (a) => a.opportunityId && a.opportunityId.type === 'Hackathons'
  ).length;
  const appliedCount = applications.filter((a) =>
    ['Applied', 'Assessment', 'Interview', 'Selected'].includes(a.status)
  ).length;

  const existingIds = new Set((profile.badges || []).map((b) => b.id));
  for (const badge of BADGE_CATALOG) {
    if (!existingIds.has(badge.id) && badge.check({ profile, completedModulesCount, projectCount, sessionCount, hackathonCount, appliedCount })) {
      profile.badges.push({
        id: badge.id,
        name: badge.name,
        description: badge.description,
        icon: badge.icon,
        earnedAt: new Date(),
      });
    }
  }

  await profile.save();
  return profile;
}

module.exports = { awardXpAndEvaluateBadges, BADGE_CATALOG };
