const express = require('express');
const LearningTrack = require('../models/LearningTrack');
const LearningModule = require('../models/LearningModule');
const LearningProgress = require('../models/LearningProgress');
const StudentProfile = require('../models/StudentProfile');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const MentorSession = require('../models/MentorSession');
const SessionRegistration = require('../models/SessionRegistration');
const CodingProfile = require('../models/CodingProfile');
const Notification = require('../models/Notification');
const { authenticate, authorize } = require('../middleware/auth');
const { awardXpAndEvaluateBadges } = require('../utils/gamification');

const router = express.Router();

function computeProgressionStage(percentage) {
  if (percentage >= 90) return 'Project Ready';
  if (percentage >= 60) return 'Advanced';
  if (percentage >= 25) return 'Intermediate';
  return 'Beginner';
}

// GET /api/student/dashboard
router.get('/dashboard', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const studentId = req.user._id;
    const [
      profile,
      tracks,
      modules,
      progressList,
      applications,
      sessions,
      registrations,
      codingProfile,
      opportunities,
      unreadNotifications,
    ] = await Promise.all([
      StudentProfile.findOne({ userId: studentId }),
      LearningTrack.find().lean(),
      LearningModule.find().sort({ order: 1 }).lean(),
      LearningProgress.find({ studentId }).lean(),
      Application.find({ studentId }).lean(),
      MentorSession.find({ status: 'upcoming' }).populate('mentorId', 'fullName avatarInitials').sort({ date: 1 }).lean(),
      SessionRegistration.find({ studentId, status: 'registered' }).lean(),
      CodingProfile.findOne({ studentId }).lean(),
      Opportunity.find().sort({ createdAt: -1 }).limit(12).lean(),
      Notification.countDocuments({ userId: studentId, isRead: false }),
    ]);

    const modulesByTrack = {};
    modules.forEach((m) => {
      const tid = m.trackId.toString();
      if (!modulesByTrack[tid]) modulesByTrack[tid] = [];
      modulesByTrack[tid].push(m);
    });

    const progressMap = {};
    progressList.forEach((p) => {
      progressMap[p.trackId.toString()] = p;
    });

    let totalCompletedModules = 0;
    const activeTracks = [];
    tracks.forEach((t) => {
      const tid = t._id.toString();
      const trackMods = modulesByTrack[tid] || [];
      const prog = progressMap[tid];
      const completedSet = new Set((prog?.completedModuleIds || []).map((id) => id.toString()));
      const completedCount = trackMods.filter((m) => completedSet.has(m._id.toString())).length;
      totalCompletedModules += completedCount;

      if (prog || completedCount > 0) {
        const percentage = trackMods.length ? Math.round((completedCount / trackMods.length) * 100) : 0;
        const nextModule = trackMods.find((m) => !completedSet.has(m._id.toString())) || trackMods[trackMods.length - 1];
        activeTracks.push({
          ...t,
          totalModules: trackMods.length,
          completedModules: completedCount,
          progressPercentage: percentage,
          stage: computeProgressionStage(percentage),
          nextLesson: nextModule ? nextModule.title : 'Track Completed!',
        });
      }
    });

    const interests = (profile?.technicalInterests || []).map((i) => i.toLowerCase());
    const recommendedTracks = tracks
      .filter((t) =>
        interests.length === 0 ||
        interests.some((int) => t.title.toLowerCase().includes(int) || t.category.toLowerCase().includes(int))
      )
      .slice(0, 3);

    const recommendedOpportunities = opportunities
      .filter((o) =>
        interests.length === 0 ||
        interests.some(
          (int) =>
            o.domain.toLowerCase().includes(int) ||
            (o.requiredSkills || []).some((s) => s.toLowerCase().includes(int))
        )
      )
      .slice(0, 4);

    const registeredIds = new Set(registrations.map((r) => r.sessionId.toString()));
    const upcomingSessions = sessions.slice(0, 4).map((s) => ({
      ...s,
      mentorName: s.mentorId?.fullName || 'SkillMint Mentor',
      isRegistered: registeredIds.has(s._id.toString()),
    }));

    const appliedStatuses = ['Applied', 'Assessment', 'Interview', 'Selected'];
    const applicationsSubmitted = applications.filter((a) => appliedStatuses.includes(a.status)).length;

    res.json({
      success: true,
      dashboard: {
        studentName: req.user.fullName,
        firstName: req.user.fullName.split(' ')[0],
        streakDays: profile?.streakDays || 1,
        xp: profile?.xp || 0,
        badges: profile?.badges || [],
        unreadNotifications,
        growthOverview: {
          skillsCompleted: totalCompletedModules,
          learningHours: profile?.learningHours || 0,
          codingProblemsSolved: codingProfile?.stats?.totalProblemsSolved || 0,
          codingDataMode: codingProfile?.dataSourceMode || 'demo_insights',
          activeLearningTracks: activeTracks.length,
          applicationsSubmitted,
        },
        continueLearning: activeTracks,
        recommendedForYou: {
          tracks: recommendedTracks.length ? recommendedTracks : tracks.slice(0, 3),
          opportunities: recommendedOpportunities.length ? recommendedOpportunities : opportunities.slice(0, 3),
          sessions: upcomingSessions.slice(0, 2),
        },
        upcomingSessions,
        weeklyActivity: profile?.weeklyActivity || [],
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/tracks (accessible to all authenticated roles)
router.get('/tracks', authenticate, async (req, res, next) => {
  try {
    const { category, difficulty, search } = req.query;
    const filter = {};
    if (category && category !== 'All') filter.category = category;
    if (difficulty && difficulty !== 'All') filter.difficulty = difficulty;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    const [tracks, modules, progressList, profile] = await Promise.all([
      LearningTrack.find(filter).sort({ isFeatured: -1, createdAt: 1 }).lean(),
      LearningModule.find().sort({ order: 1 }).lean(),
      req.user.role === 'student'
        ? LearningProgress.find({ studentId: req.user._id }).lean()
        : Promise.resolve([]),
      req.user.role === 'student'
        ? StudentProfile.findOne({ userId: req.user._id }).lean()
        : Promise.resolve(null),
    ]);

    const modCountMap = {};
    modules.forEach((m) => {
      const tid = m.trackId.toString();
      modCountMap[tid] = (modCountMap[tid] || 0) + 1;
    });

    const progMap = {};
    progressList.forEach((p) => {
      progMap[p.trackId.toString()] = (p.completedModuleIds || []).length;
    });

    const interests = (profile?.technicalInterests || []).map((i) => i.toLowerCase());

    const enriched = tracks.map((t) => {
      const totalModules = modCountMap[t._id.toString()] || 0;
      const completedModules = progMap[t._id.toString()] || 0;
      const progressPercentage = totalModules ? Math.round((completedModules / totalModules) * 100) : 0;
      const isRecommended = interests.some(
        (int) => t.title.toLowerCase().includes(int) || t.category.toLowerCase().includes(int)
      );
      return {
        ...t,
        totalModules,
        completedModules,
        progressPercentage,
        stage: computeProgressionStage(progressPercentage),
        isRecommended,
      };
    });

    res.json({ success: true, tracks: enriched });
  } catch (err) {
    next(err);
  }
});

// GET /api/tracks/:trackId
router.get('/tracks/:trackId', authenticate, async (req, res, next) => {
  try {
    const track = await LearningTrack.findById(req.params.trackId).lean();
    if (!track) return res.status(404).json({ success: false, message: 'Learning track not found.' });

    const [modules, progress] = await Promise.all([
      LearningModule.find({ trackId: track._id }).sort({ order: 1 }).lean(),
      req.user.role === 'student'
        ? LearningProgress.findOne({ studentId: req.user._id, trackId: track._id }).lean()
        : Promise.resolve(null),
    ]);

    const completedSet = new Set((progress?.completedModuleIds || []).map((id) => id.toString()));
    const quizMap = {};
    (progress?.quizScores || []).forEach((q) => {
      quizMap[q.moduleId.toString()] = q;
    });

    const enrichedModules = modules.map((m) => ({
      ...m,
      isCompleted: completedSet.has(m._id.toString()),
      checklistDoneIndices: (progress?.completedChecklistItems || [])
        .filter((c) => c.moduleId.toString() === m._id.toString())
        .map((c) => c.itemIndex),
      quizResult: quizMap[m._id.toString()] || null,
    }));

    const completedCount = enrichedModules.filter((m) => m.isCompleted).length;
    const progressPercentage = modules.length ? Math.round((completedCount / modules.length) * 100) : 0;

    res.json({
      success: true,
      track: {
        ...track,
        totalModules: modules.length,
        completedModules: completedCount,
        progressPercentage,
        stage: computeProgressionStage(progressPercentage),
      },
      modules: enrichedModules,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/tracks/:trackId/modules/:moduleId/toggle
router.post('/tracks/:trackId/modules/:moduleId/toggle', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const { trackId, moduleId } = req.params;
    const mod = await LearningModule.findOne({ _id: moduleId, trackId });
    if (!mod) return res.status(404).json({ success: false, message: 'Module not found.' });

    let progress = await LearningProgress.findOne({ studentId: req.user._id, trackId });
    if (!progress) {
      progress = await LearningProgress.create({
        studentId: req.user._id,
        trackId,
        completedModuleIds: [],
      });
    }

    const exists = progress.completedModuleIds.some((id) => id.toString() === moduleId);
    let xpAwarded = 0;
    if (exists) {
      progress.completedModuleIds = progress.completedModuleIds.filter((id) => id.toString() !== moduleId);
    } else {
      progress.completedModuleIds.push(moduleId);
      xpAwarded = 50;
    }
    progress.lastAccessedAt = new Date();
    await progress.save();

    const updatedProfile = await awardXpAndEvaluateBadges(
      req.user._id,
      xpAwarded,
      xpAwarded > 0 ? (mod.estimatedMinutes || 45) / 60 : 0
    );

    const totalModules = await LearningModule.countDocuments({ trackId });
    const completedCount = progress.completedModuleIds.length;
    const progressPercentage = totalModules ? Math.round((completedCount / totalModules) * 100) : 0;

    res.json({
      success: true,
      isCompleted: !exists,
      xpAwarded,
      totalXp: updatedProfile?.xp || 0,
      completedModules: completedCount,
      totalModules,
      progressPercentage,
      stage: computeProgressionStage(progressPercentage),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/tracks/:trackId/modules/:moduleId/checklist
router.post('/tracks/:trackId/modules/:moduleId/checklist', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const { trackId, moduleId } = req.params;
    const { itemIndex } = req.body;
    if (typeof itemIndex !== 'number') {
      return res.status(400).json({ success: false, message: 'itemIndex is required.' });
    }

    let progress = await LearningProgress.findOne({ studentId: req.user._id, trackId });
    if (!progress) {
      progress = await LearningProgress.create({ studentId: req.user._id, trackId });
    }

    const idx = progress.completedChecklistItems.findIndex(
      (c) => c.moduleId.toString() === moduleId && c.itemIndex === itemIndex
    );
    if (idx >= 0) {
      progress.completedChecklistItems.splice(idx, 1);
    } else {
      progress.completedChecklistItems.push({ moduleId, itemIndex });
    }
    await progress.save();

    res.json({
      success: true,
      checklistDoneIndices: progress.completedChecklistItems
        .filter((c) => c.moduleId.toString() === moduleId)
        .map((c) => c.itemIndex),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/tracks/:trackId/modules/:moduleId/quiz
router.post('/tracks/:trackId/modules/:moduleId/quiz', authenticate, authorize('student'), async (req, res, next) => {
  try {
    const { trackId, moduleId } = req.params;
    const { answers = [] } = req.body;
    const mod = await LearningModule.findOne({ _id: moduleId, trackId });
    if (!mod) return res.status(404).json({ success: false, message: 'Module not found.' });

    const quiz = mod.quiz || [];
    if (!quiz.length) return res.status(400).json({ success: false, message: 'No quiz for this module.' });

    let score = 0;
    const feedback = quiz.map((q, i) => {
      const correct = answers[i] === q.correctIndex;
      if (correct) score += 1;
      return {
        questionIndex: i,
        selected: answers[i],
        correctIndex: q.correctIndex,
        isCorrect: correct,
        explanation: q.explanation || '',
      };
    });

    const passed = score >= Math.ceil(quiz.length * 0.6);

    let progress = await LearningProgress.findOne({ studentId: req.user._id, trackId });
    if (!progress) {
      progress = await LearningProgress.create({ studentId: req.user._id, trackId });
    }

    const existingIdx = progress.quizScores.findIndex((q) => q.moduleId.toString() === moduleId);
    const entry = { moduleId, score, total: quiz.length, passed, completedAt: new Date() };
    if (existingIdx >= 0) progress.quizScores[existingIdx] = entry;
    else progress.quizScores.push(entry);

    if (passed && !progress.completedModuleIds.some((id) => id.toString() === moduleId)) {
      progress.completedModuleIds.push(moduleId);
    }
    await progress.save();

    const updatedProfile = await awardXpAndEvaluateBadges(req.user._id, passed ? 40 : 10, 0);

    res.json({
      success: true,
      score,
      total: quiz.length,
      passed,
      feedback,
      totalXp: updatedProfile?.xp || 0,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
