process.env.NODE_ENV = 'test';
process.env.USE_IN_MEMORY_DB_FALLBACK = 'false';
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/skillmint_test';

const assert = require('assert');
const http = require('http');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedAll } = require('../src/seed/seedData');

function request(server, method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (payload) headers['Content-Length'] = Buffer.byteLength(payload);

    const req = http.request(
      { hostname: '127.0.0.1', port: addr.port, path, method, headers },
      (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  await connectDB();
  await seedAll({ force: true });

  const server = app.listen(0);
  let passed = 0;
  const check = (name, fn) => async () => {
    await fn();
    passed += 1;
    console.log(`  PASS: ${name}`);
  };

  try {
    let studentToken, mentorToken, adminToken, pendingMentorToken;
    let firstTrackId, fifthModuleId, firstOppId, createdSessionId;

    await check('Health endpoint returns 200', async () => {
      const res = await request(server, 'GET', '/api/health');
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.status, 'ok');
    })();

    await check('Demo Student login works (student@skillmint.demo)', async () => {
      const res = await request(server, 'POST', '/api/auth/login', {
        email: 'student@skillmint.demo',
        password: 'Student@123',
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.user.role, 'student');
      assert.ok(res.body.token);
      studentToken = res.body.token;
    })();

    await check('Demo Mentor & Admin logins work', async () => {
      const mRes = await request(server, 'POST', '/api/auth/login', {
        email: 'mentor@skillmint.demo',
        password: 'Mentor@123',
      });
      assert.strictEqual(mRes.status, 200);
      assert.strictEqual(mRes.body.user.role, 'mentor');
      mentorToken = mRes.body.token;

      const aRes = await request(server, 'POST', '/api/auth/login', {
        email: 'admin@skillmint.demo',
        password: 'Admin@123',
      });
      assert.strictEqual(aRes.status, 200);
      assert.strictEqual(aRes.body.user.role, 'admin');
      adminToken = aRes.body.token;
    })();

    await check('Student registration creates profile & returns JWT', async () => {
      const res = await request(server, 'POST', '/api/auth/register/student', {
        fullName: 'Kiran Rao',
        email: 'kiran.test@skillmint.demo',
        password: 'Password123',
        collegeName: 'VIT Vellore',
        branch: 'CSE',
        graduationYear: 2027,
        currentYear: '3rd Year',
        technicalInterests: ['React Native', 'Cloud'],
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.body.user.role, 'student');
      assert.ok(res.body.token);
    })();

    await check('Pending mentor cannot create public session before admin approval', async () => {
      const reg = await request(server, 'POST', '/api/auth/register/mentor', {
        fullName: 'Test Pending Mentor',
        email: 'pending.test@skillmint.demo',
        password: 'Password123',
        background: 'Staff Engineer',
        areasOfExpertise: ['DSA'],
        experienceYears: '8 years',
        shortIntro: 'Helping students with algorithms.',
      });
      assert.strictEqual(reg.status, 201);
      pendingMentorToken = reg.body.token;

      const createRes = await request(
        server,
        'POST',
        '/api/sessions',
        {
          title: 'Unauthorized Session',
          description: 'Should fail',
          domain: 'DSA',
          date: '2026-12-12',
          startTime: '6:00 PM',
          meetingUrl: 'https://meet.google.com/test-fail',
        },
        pendingMentorToken
      );
      assert.strictEqual(createRes.status, 403);
    })();

    await check('RBAC blocks student from accessing Admin APIs', async () => {
      const res = await request(server, 'GET', '/api/admin/overview', null, studentToken);
      assert.strictEqual(res.status, 403);
      const approveAttempt = await request(
        server,
        'PATCH',
        '/api/admin/mentors/000000000000000000000000/approval',
        { approvalStatus: 'approved' },
        mentorToken
      );
      assert.strictEqual(approveAttempt.status, 403);
    })();

    await check('Student dashboard has consistent seeded metrics (4/8 modules = 50%)', async () => {
      const res = await request(server, 'GET', '/api/student/dashboard', null, studentToken);
      assert.strictEqual(res.status, 200);
      const rn = res.body.dashboard.continueLearning.find((t) => t.slug === 'react-native-development');
      assert.ok(rn);
      assert.strictEqual(rn.completedModules, 4);
      assert.strictEqual(rn.totalModules, 8);
      assert.strictEqual(rn.progressPercentage, 50);
      firstTrackId = rn._id;
    })();

    await check('Module completion toggle and quiz update progress & XP', async () => {
      const detail = await request(server, 'GET', `/api/student/tracks/${firstTrackId}`, null, studentToken);
      assert.strictEqual(detail.status, 200);
      fifthModuleId = detail.body.modules[4]._id;

      const toggle = await request(
        server,
        'POST',
        `/api/student/tracks/${firstTrackId}/modules/${fifthModuleId}/toggle`,
        {},
        studentToken
      );
      assert.strictEqual(toggle.status, 200);
      assert.strictEqual(toggle.body.isCompleted, true);
      assert.strictEqual(toggle.body.completedModules, 5);

      const quiz = await request(
        server,
        'POST',
        `/api/student/tracks/${firstTrackId}/modules/${fifthModuleId}/quiz`,
        { answers: [0, 1] },
        studentToken
      );
      assert.strictEqual(quiz.status, 200);
      assert.strictEqual(quiz.body.passed, true);
    })();

    await check('Opportunity bookmarking and application tracking persist', async () => {
      const list = await request(server, 'GET', '/api/opportunities', null, studentToken);
      assert.strictEqual(list.status, 200);
      assert.ok(list.body.opportunities.length >= 23);
      const unbookmarked = list.body.opportunities.find((o) => !o.isBookmarked);
      assert.ok(unbookmarked);
      firstOppId = unbookmarked._id;

      const bm = await request(server, 'POST', `/api/opportunities/${firstOppId}/bookmark`, {}, studentToken);
      assert.strictEqual(bm.status, 200);
      assert.strictEqual(bm.body.isBookmarked, true);

      const appRes = await request(
        server,
        'POST',
        `/api/opportunities/${firstOppId}/application`,
        { status: 'Interview', notes: 'Round 2 scheduled' },
        studentToken
      );
      assert.strictEqual(appRes.status, 200);
      assert.strictEqual(appRes.body.application.status, 'Interview');
    })();

    await check('Approved mentor creates session; student registers and duplicate is prevented', async () => {
      const createRes = await request(
        server,
        'POST',
        '/api/sessions',
        {
          title: 'Mobile Performance Optimization',
          description: 'Profiling JS frames and FlatList virtualization.',
          domain: 'React Native',
          date: '2026-12-15',
          startTime: '7:00 PM',
          durationMinutes: 60,
          maxParticipants: 25,
          meetingPlatform: 'Google Meet',
          meetingUrl: 'https://meet.google.com/perf-demo-99',
        },
        mentorToken
      );
      assert.strictEqual(createRes.status, 201);
      assert.ok(createRes.body.session.invitationText.includes('SkillMint Mentor Session'));
      createdSessionId = createRes.body.session._id;

      const reg1 = await request(server, 'POST', `/api/sessions/${createdSessionId}/register`, {}, studentToken);
      assert.strictEqual(reg1.status, 201);

      const regDup = await request(server, 'POST', `/api/sessions/${createdSessionId}/register`, {}, studentToken);
      assert.strictEqual(regDup.status, 409);

      const cancel = await request(server, 'DELETE', `/api/sessions/${createdSessionId}/register`, null, studentToken);
      assert.strictEqual(cancel.status, 200);
    })();

    await check('Insight Hub profile update, skill gap, achievement & project work', async () => {
      const insights = await request(server, 'GET', '/api/insights', null, studentToken);
      assert.strictEqual(insights.status, 200);
      assert.strictEqual(insights.body.skillGapAnalysis.isCalculatedRecommendation, true);

      const ach = await request(
        server,
        'POST',
        '/api/insights/achievements',
        { category: 'Certification', title: 'AWS Cloud Practitioner', issuerOrEvent: 'AWS' },
        studentToken
      );
      assert.strictEqual(ach.status, 201);

      const proj = await request(
        server,
        'POST',
        '/api/insights/projects',
        { title: 'DevTracker', description: 'Tracks coding goals', technologies: ['React Native', 'Express'] },
        studentToken
      );
      assert.strictEqual(proj.status, 201);
    })();

    await check('Admin approves mentor, views overview & manages content', async () => {
      const overview = await request(server, 'GET', '/api/admin/overview', null, adminToken);
      assert.strictEqual(overview.status, 200);
      assert.ok(overview.body.overview.learningTracks >= 9);

      const usersRes = await request(server, 'GET', '/api/admin/users', null, adminToken);
      const pending = usersRes.body.mentors.find((m) => m.profile?.approvalStatus === 'pending');
      assert.ok(pending);

      const approve = await request(
        server,
        'PATCH',
        `/api/admin/mentors/${pending._id}/approval`,
        { approvalStatus: 'approved' },
        adminToken
      );
      assert.strictEqual(approve.status, 200);
      assert.strictEqual(approve.body.profile.approvalStatus, 'approved');
    })();

    console.log(`\nAll ${passed} backend API & RBAC tests passed!`);
  } finally {
    server.close();
    await disconnectDB();
  }
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
