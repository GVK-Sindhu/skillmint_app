import { apiClient, getOfflineDemoEnabled } from './api';
import { loadSandbox, saveSandbox } from './offlineDemoEngine';

function stageFromPct(pct) {
  if (pct >= 90) return 'Project Ready';
  if (pct >= 60) return 'Advanced';
  if (pct >= 25) return 'Intermediate';
  return 'Beginner';
}

export const skillmintService = {
  // ---------------- STUDENT DASHBOARD & TRACKS ----------------
  async getStudentDashboard(user) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/student/dashboard');
      return res.data.dashboard;
    }
    const db = await loadSandbox();
    const stu = db.users.find((u) => u.id === user.id) || user;
    const p = stu.profile || {};
    const continueLearning = db.tracks
      .filter((t) => (t.completedIds || []).length > 0)
      .map((t) => {
        const total = t.modules.length;
        const done = t.completedIds.length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const nextMod = t.modules.find((m) => !t.completedIds.includes(m._id)) || t.modules[t.modules.length - 1];
        return {
          ...t,
          totalModules: total,
          completedModules: done,
          progressPercentage: pct,
          stage: stageFromPct(pct),
          nextLesson: nextMod?.title || 'Completed',
        };
      });
    const totalCompleted = db.tracks.reduce((acc, t) => acc + (t.completedIds || []).length, 0);
    return {
      studentName: stu.fullName,
      firstName: stu.fullName.split(' ')[0],
      streakDays: p.streakDays || 1,
      xp: p.xp || 0,
      badges: p.badges || [],
      unreadNotifications: db.notifications.filter((n) => !n.isRead).length,
      growthOverview: {
        skillsCompleted: totalCompleted,
        learningHours: p.learningHours || 0,
        codingProblemsSolved: db.codingProfile?.stats?.totalProblemsSolved || 0,
        codingDataMode: db.codingProfile?.dataSourceMode || 'demo_insights',
        activeLearningTracks: continueLearning.length,
        applicationsSubmitted: db.applications.filter((a) => ['Applied', 'Assessment', 'Interview', 'Selected'].includes(a.status)).length,
      },
      continueLearning,
      recommendedForYou: {
        tracks: db.tracks.slice(0, 3),
        opportunities: db.opportunities.slice(0, 3),
        sessions: db.sessions.slice(0, 2),
      },
      upcomingSessions: db.sessions.filter((s) => s.status === 'upcoming').map((s) => ({
        ...s,
        isRegistered: (s.registeredStudentIds || []).includes(stu.id),
      })),
      weeklyActivity: p.weeklyActivity || [],
    };
  },

  async getTracks(params = {}) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/student/tracks', { params });
      return res.data.tracks;
    }
    const db = await loadSandbox();
    return db.tracks
      .filter((t) => (!params.category || params.category === 'All' || t.category === params.category))
      .map((t) => {
        const total = t.modules.length;
        const done = (t.completedIds || []).length;
        const pct = total ? Math.round((done / total) * 100) : 0;
        return {
          ...t,
          totalModules: total,
          completedModules: done,
          progressPercentage: pct,
          stage: stageFromPct(pct),
          isRecommended: ['React Native', 'DSA', 'Full Stack Web'].some((k) => t.title.includes(k)),
        };
      });
  },

  async getTrackDetail(trackId) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get(`/student/tracks/${trackId}`);
      return res.data;
    }
    const db = await loadSandbox();
    const t = db.tracks.find((x) => x._id === trackId);
    const total = t.modules.length;
    const done = (t.completedIds || []).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return {
      track: { ...t, totalModules: total, completedModules: done, progressPercentage: pct, stage: stageFromPct(pct) },
      modules: t.modules.map((m) => ({
        ...m,
        isCompleted: (t.completedIds || []).includes(m._id),
        checklistDoneIndices: m.checklistDoneIndices || [],
        quizResult: m.quizResult || null,
      })),
    };
  },

  async toggleModule(trackId, moduleId) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post(`/student/tracks/${trackId}/modules/${moduleId}/toggle`);
      return res.data;
    }
    const db = await loadSandbox();
    const t = db.tracks.find((x) => x._id === trackId);
    const idx = t.completedIds.indexOf(moduleId);
    let isCompleted = false;
    if (idx >= 0) t.completedIds.splice(idx, 1);
    else {
      t.completedIds.push(moduleId);
      isCompleted = true;
      const stu = db.users.find((u) => u.role === 'student');
      if (stu) stu.profile.xp += 50;
    }
    await saveSandbox(db);
    const pct = Math.round((t.completedIds.length / t.modules.length) * 100);
    return { isCompleted, completedModules: t.completedIds.length, totalModules: t.modules.length, progressPercentage: pct, stage: stageFromPct(pct) };
  },

  async submitModuleQuiz(trackId, moduleId, answers) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post(`/student/tracks/${trackId}/modules/${moduleId}/quiz`, { answers });
      return res.data;
    }
    const db = await loadSandbox();
    const t = db.tracks.find((x) => x._id === trackId);
    const m = t.modules.find((x) => x._id === moduleId);
    let score = 0;
    m.quiz.forEach((q, i) => { if (answers[i] === q.correctIndex) score += 1; });
    const passed = score >= Math.ceil(m.quiz.length * 0.6);
    m.quizResult = { score, total: m.quiz.length, passed };
    if (passed && !t.completedIds.includes(moduleId)) t.completedIds.push(moduleId);
    await saveSandbox(db);
    return { score, total: m.quiz.length, passed };
  },

  // ---------------- OPPORTUNITIES & APPLICATIONS ----------------
  async getOpportunities(params = {}) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/opportunities', { params });
      return res.data.opportunities;
    }
    const db = await loadSandbox();
    const stu = db.users.find((u) => u.role === 'student');
    const bms = new Set(stu?.profile?.bookmarkedOpportunityIds || []);
    return db.opportunities
      .filter((o) => (!params.type || params.type === 'All' || o.type === params.type))
      .filter((o) => (!params.workMode || params.workMode === 'All' || o.workMode === params.workMode))
      .filter((o) => !params.search || o.title.toLowerCase().includes(params.search.toLowerCase()) || o.organization.toLowerCase().includes(params.search.toLowerCase()))
      .map((o) => ({
        ...o,
        isBookmarked: bms.has(o._id),
        application: db.applications.find((a) => a.opportunityId === o._id) || null,
      }));
  },

  async toggleBookmark(oppId) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post(`/opportunities/${oppId}/bookmark`);
      return res.data;
    }
    const db = await loadSandbox();
    const stu = db.users.find((u) => u.role === 'student');
    const list = stu.profile.bookmarkedOpportunityIds || [];
    const idx = list.indexOf(oppId);
    let isBookmarked = false;
    if (idx >= 0) list.splice(idx, 1);
    else { list.push(oppId); isBookmarked = true; }
    stu.profile.bookmarkedOpportunityIds = list;
    await saveSandbox(db);
    return { isBookmarked };
  },

  async getMyApplications() {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/opportunities/applications/my');
      return res.data.applications;
    }
    const db = await loadSandbox();
    return db.applications.map((a) => ({
      ...a,
      opportunityId: db.opportunities.find((o) => o._id === a.opportunityId),
    })).filter((a) => a.opportunityId);
  },

  async updateApplication(oppId, payload) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post(`/opportunities/${oppId}/application`, payload);
      return res.data.application;
    }
    const db = await loadSandbox();
    let app = db.applications.find((a) => a.opportunityId === oppId);
    if (app) {
      Object.assign(app, payload);
    } else {
      app = { _id: `app-${Date.now()}`, opportunityId: oppId, ...payload };
      db.applications.push(app);
    }
    await saveSandbox(db);
    return app;
  },

  // ---------------- INSIGHT HUB ----------------
  async getInsights() {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/insights');
      return res.data;
    }
    const db = await loadSandbox();
    const stu = db.users.find((u) => u.role === 'student');
    return {
      codingProfile: db.codingProfile,
      achievements: db.achievements,
      projects: db.projects,
      skillGapAnalysis: {
        isCalculatedRecommendation: true,
        disclaimer: 'Local Sandbox: Calculated from track progress and demo coding metrics.',
        verifiedAssessmentsCount: 2,
        strengths: ['React Native Development (50%)', 'Data Structures & Algorithms (50%)'],
        needsImprovement: ['Hard DSA Problems (< 15)', 'Cloud & DevOps Fundamentals'],
        recommendedPaths: db.tracks.slice(0, 3).map((t) => ({ id: t._id, title: t.title, category: t.category, progressPercentage: 30 })),
        suggestedCodingPractice: ['Solve 3 Medium graph/DP problems weekly', 'Join 1 rated weekly contest'],
        suggestedProjects: ['Offline-first React Native Study Planner', 'REST API Rate Limiter'],
      },
      shareSummary: {
        studentName: stu.fullName,
        college: stu.profile.collegeName,
        branch: stu.profile.branch,
        xp: stu.profile.xp,
        badgesCount: stu.profile.badges.length,
        projectsCount: db.projects.length,
        achievementsCount: db.achievements.length,
        totalProblemsSolved: db.codingProfile.stats.totalProblemsSolved,
        shareUrl: `https://skillmint.app/portfolio/${stu.id}`,
      },
    };
  },

  async saveCodingProfiles(payload) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.put('/insights/profiles', payload);
      return res.data.codingProfile;
    }
    const db = await loadSandbox();
    Object.assign(db.codingProfile, payload);
    if (payload.manualStats) {
      const m = payload.manualStats;
      db.codingProfile.dataSourceMode = 'manual_entry';
      db.codingProfile.stats.easySolved = Number(m.easySolved || 0);
      db.codingProfile.stats.mediumSolved = Number(m.mediumSolved || 0);
      db.codingProfile.stats.hardSolved = Number(m.hardSolved || 0);
      db.codingProfile.stats.totalProblemsSolved = Number(m.totalProblemsSolved || 0);
    }
    await saveSandbox(db);
    return db.codingProfile;
  },

  async syncGitHub(username) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post('/insights/sync-github', { username });
      return res.data;
    }
    throw new Error('Live GitHub API sync requires connecting to the SkillMint backend server.');
  },

  async syncCodolio(codolioInput) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post('/insights/sync-codolio', { codolioInput });
      return res.data;
    }
    return {
      liveIntegrationSupported: false,
      message: 'Local Sandbox active. Connect to SkillMint backend to query public Codolio profile availability.',
    };
  },

  async addAchievement(payload) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post('/insights/achievements', payload);
      return res.data.achievement;
    }
    const db = await loadSandbox();
    const ach = { _id: `ach-${Date.now()}`, ...payload };
    db.achievements.unshift(ach);
    await saveSandbox(db);
    return ach;
  },

  async addProject(payload) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post('/insights/projects', payload);
      return res.data.project;
    }
    const db = await loadSandbox();
    const prj = {
      _id: `prj-${Date.now()}`,
      ...payload,
      technologies: Array.isArray(payload.technologies)
        ? payload.technologies
        : String(payload.technologies || '').split(',').map((s) => s.trim()).filter(Boolean),
    };
    db.projects.unshift(prj);
    await saveSandbox(db);
    return prj;
  },

  // ---------------- SESSIONS & MENTORS ----------------
  async getSessions(userId) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/sessions');
      return res.data.sessions;
    }
    const db = await loadSandbox();
    return db.sessions.map((s) => {
      const regs = s.registeredStudentIds || [];
      return {
        ...s,
        registeredCount: regs.length,
        isRegistered: regs.includes(userId),
        isFull: regs.length >= s.maxParticipants,
        invitationText: `SkillMint Mentor Session\nTopic: ${s.title}\nMentor: ${s.mentorName}\nDate: ${s.date}\nTime: ${s.startTime}\nJoin the session:\n${s.meetingUrl}\nOrganized through SkillMint.`,
      };
    });
  },

  async getMentors() {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/sessions/mentors');
      return res.data.mentors;
    }
    const db = await loadSandbox();
    return db.users
      .filter((u) => u.role === 'mentor' && u.profile?.approvalStatus === 'approved')
      .map((u) => ({ id: u.id, fullName: u.fullName, avatarInitials: u.avatarInitials, ...u.profile }));
  },

  async registerSession(sessionId, userId) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post(`/sessions/${sessionId}/register`);
      return res.data;
    }
    const db = await loadSandbox();
    const s = db.sessions.find((x) => x._id === sessionId);
    if (!s.registeredStudentIds) s.registeredStudentIds = [];
    if (s.registeredStudentIds.includes(userId)) throw new Error('Already registered.');
    s.registeredStudentIds.push(userId);
    await saveSandbox(db);
    return { registeredCount: s.registeredStudentIds.length };
  },

  async cancelSessionRegistration(sessionId, userId) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.delete(`/sessions/${sessionId}/register`);
      return res.data;
    }
    const db = await loadSandbox();
    const s = db.sessions.find((x) => x._id === sessionId);
    s.registeredStudentIds = (s.registeredStudentIds || []).filter((id) => id !== userId);
    await saveSandbox(db);
    return { registeredCount: s.registeredStudentIds.length };
  },

  async getMentorDashboard(user) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/sessions/mentor/dashboard');
      return res.data;
    }
    const db = await loadSandbox();
    const me = db.users.find((u) => u.id === user.id) || user;
    const mySessions = db.sessions.filter((s) => s.mentorId === me.id).map((s) => ({
      ...s,
      registeredCount: (s.registeredStudentIds || []).length,
      participants: (s.registeredStudentIds || []).map((sid) => {
        const stu = db.users.find((u) => u.id === sid);
        return { id: sid, fullName: stu?.fullName || 'Student', email: stu?.email || '' };
      }),
      invitationText: `SkillMint Mentor Session\nTopic: ${s.title}\nMentor: ${me.fullName}\nDate: ${s.date}\nTime: ${s.startTime}\nJoin the session:\n${s.meetingUrl}\nOrganized through SkillMint.`,
    }));
    return {
      mentorProfile: me.profile,
      stats: {
        totalStudentsHelped: me.profile?.totalStudentsHelped || 0,
        upcomingSessions: mySessions.filter((s) => s.status === 'upcoming').length,
        completedSessions: mySessions.filter((s) => s.status === 'completed').length,
        totalRegistrations: mySessions.reduce((acc, s) => acc + s.registeredCount, 0),
        areasOfExpertise: me.profile?.areasOfExpertise || [],
        approvalStatus: me.profile?.approvalStatus || 'pending',
      },
      sessions: mySessions,
    };
  },

  async createSession(payload, user) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post('/sessions', payload);
      return res.data.session;
    }
    const db = await loadSandbox();
    const me = db.users.find((u) => u.id === user.id);
    if (me?.profile?.approvalStatus !== 'approved') {
      throw new Error('Your mentor application is pending admin approval.');
    }
    const created = {
      _id: `ses-${Date.now()}`,
      mentorId: user.id,
      mentorName: user.fullName,
      ...payload,
      status: 'upcoming',
      registeredStudentIds: [],
      shareCode: Date.now().toString(36),
    };
    db.sessions.unshift(created);
    await saveSandbox(db);
    return {
      ...created,
      invitationText: `SkillMint Mentor Session\nTopic: ${created.title}\nMentor: ${user.fullName}\nDate: ${created.date}\nTime: ${created.startTime}\nJoin the session:\n${created.meetingUrl}\nOrganized through SkillMint.`,
    };
  },

  async updateSessionStatus(sessionId, status) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.patch(`/sessions/${sessionId}`, { status });
      return res.data.session;
    }
    const db = await loadSandbox();
    const s = db.sessions.find((x) => x._id === sessionId);
    if (s) s.status = status;
    await saveSandbox(db);
    return s;
  },

  // ---------------- COMMUNITY & NOTIFICATIONS ----------------
  async getCommunityPosts(type = 'All') {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/community', { params: { type } });
      return res.data.posts;
    }
    const db = await loadSandbox();
    return db.communityPosts.filter((p) => type === 'All' || p.type === type);
  },

  async createCommunityPost(payload, user) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post('/community', payload);
      return res.data.post;
    }
    const db = await loadSandbox();
    const post = {
      _id: `post-${Date.now()}`,
      ...payload,
      authorName: user.fullName,
      authorRole: user.role,
      authorInitials: user.avatarInitials,
      likesCount: 0,
      isLiked: false,
      replies: [],
      moderationStatus: 'visible',
    };
    db.communityPosts.unshift(post);
    await saveSandbox(db);
    return post;
  },

  async toggleLikePost(postId) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post(`/community/${postId}/like`);
      return res.data;
    }
    const db = await loadSandbox();
    const p = db.communityPosts.find((x) => x._id === postId);
    p.isLiked = !p.isLiked;
    p.likesCount += p.isLiked ? 1 : -1;
    await saveSandbox(db);
    return { isLiked: p.isLiked, likesCount: p.likesCount };
  },

  async replyCommunityPost(postId, content, user) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post(`/community/${postId}/reply`, { content });
      return res.data.replies;
    }
    const db = await loadSandbox();
    const p = db.communityPosts.find((x) => x._id === postId);
    p.replies.push({ authorName: user.fullName, authorRole: user.role, content });
    await saveSandbox(db);
    return p.replies;
  },

  async reportCommunityPost(postId) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post(`/community/${postId}/report`, { reason: 'Flagged from mobile app' });
      return res.data;
    }
    return { success: true };
  },

  async getNotifications() {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/community/notifications');
      return res.data.notifications;
    }
    const db = await loadSandbox();
    return db.notifications;
  },

  async markAllNotificationsRead() {
    if (!(await getOfflineDemoEnabled())) {
      await apiClient.patch('/community/notifications/read-all');
      return;
    }
    const db = await loadSandbox();
    db.notifications.forEach((n) => { n.isRead = true; });
    await saveSandbox(db);
  },

  // ---------------- ADMIN ----------------
  async getAdminOverview() {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/admin/overview');
      return res.data;
    }
    const db = await loadSandbox();
    return {
      overview: {
        totalStudents: db.users.filter((u) => u.role === 'student').length,
        totalMentors: db.users.filter((u) => u.role === 'mentor').length,
        activeMentors: db.users.filter((u) => u.role === 'mentor' && u.profile?.approvalStatus === 'approved').length,
        pendingMentors: db.users.filter((u) => u.role === 'mentor' && u.profile?.approvalStatus === 'pending').length,
        totalSessions: db.sessions.length,
        publishedOpportunities: db.opportunities.length,
        learningTracks: db.tracks.length,
        studentEngagement: { sessionRegistrations: 5, applicationsSubmitted: db.applications.length, activeLearners: 3 },
        flaggedPosts: 0,
      },
      analytics: {
        popularTracks: db.tracks.slice(0, 4).map((t, i) => ({ title: t.title, learners: 12 - i * 2 })),
        opportunityBreakdown: [{ type: 'Internships', count: 2 }, { type: 'Hackathons', count: 1 }],
      },
    };
  },

  async getAdminUsers() {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/admin/users');
      return res.data;
    }
    const db = await loadSandbox();
    return {
      students: db.users.filter((u) => u.role === 'student').map((u) => ({ ...u, _id: u.id })),
      mentors: db.users.filter((u) => u.role === 'mentor').map((u) => ({ ...u, _id: u.id })),
    };
  },

  async setMentorApproval(userId, approvalStatus) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.patch(`/admin/mentors/${userId}/approval`, { approvalStatus });
      return res.data;
    }
    const db = await loadSandbox();
    const m = db.users.find((u) => u.id === userId);
    if (m) m.profile.approvalStatus = approvalStatus;
    await saveSandbox(db);
    return { profile: m?.profile };
  },

  async setUserStatus(userId, status) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.patch(`/admin/users/${userId}/status`, { status });
      return res.data;
    }
    const db = await loadSandbox();
    const u = db.users.find((x) => x.id === userId);
    if (u) u.status = status;
    await saveSandbox(db);
    return { user: u };
  },

  async adminCreateTrack(payload) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post('/admin/tracks', payload);
      return res.data.track;
    }
    const db = await loadSandbox();
    const trk = { _id: `trk-${Date.now()}`, ...payload, modules: [], completedIds: [], accentColor: '#1E3A6C' };
    db.tracks.push(trk);
    await saveSandbox(db);
    return trk;
  },

  async adminCreateOpportunity(payload) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.post('/admin/opportunities', payload);
      return res.data.opportunity;
    }
    const db = await loadSandbox();
    const opp = { _id: `opp-${Date.now()}`, ...payload, logoText: payload.organization.slice(0, 2).toUpperCase() };
    db.opportunities.unshift(opp);
    await saveSandbox(db);
    return opp;
  },

  async getAdminReports() {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.get('/admin/reports');
      return res.data.reportedPosts;
    }
    return [];
  },

  async moderatePost(postId, moderationStatus) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.patch(`/admin/community/${postId}/moderate`, { moderationStatus });
      return res.data;
    }
    return { success: true };
  },

  async updateProfile(payload) {
    if (!(await getOfflineDemoEnabled())) {
      const res = await apiClient.put('/auth/profile', payload);
      return res.data.user;
    }
    const db = await loadSandbox();
    return db.users[0];
  },
};
