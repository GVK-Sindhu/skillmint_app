# SkillMint – Student Growth, Mentorship & Opportunity Ecosystem

> **Learn. Build. Grow. Get Hired.**
> `LEARN → PRACTICE → ENHANCE → COLLABORATE → APPLY → ACHIEVE`

SkillMint is a cross-platform React Native + Expo mobile application backed by Node.js, Express.js, and MongoDB with JWT authentication and Role-Based Access Control (RBAC) for **Students**, **Volunteer Mentors**, and **Admins**.

---

## 1. Project Folder Structure

```text
skillmintmobileapp/
├── backend/
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js
│   │   ├── models/
│   │   │   ├── Achievement.js
│   │   │   ├── Application.js
│   │   │   ├── CodingProfile.js
│   │   │   ├── CommunityPost.js
│   │   │   ├── LearningModule.js
│   │   │   ├── LearningProgress.js
│   │   │   ├── LearningTrack.js
│   │   │   ├── MentorProfile.js
│   │   │   ├── MentorSession.js
│   │   │   ├── Notification.js
│   │   │   ├── Opportunity.js
│   │   │   ├── Project.js
│   │   │   ├── SessionRegistration.js
│   │   │   ├── StudentProfile.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── adminRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── communityRoutes.js
│   │   │   ├── insightRoutes.js
│   │   │   ├── opportunityRoutes.js
│   │   │   ├── sessionRoutes.js
│   │   │   └── studentRoutes.js
│   │   ├── seed/
│   │   │   ├── runSeed.js
│   │   │   └── seedData.js
│   │   └── utils/
│   │       ├── gamification.js
│   │       └── integrations.js
│   └── tests/
│       └── api.test.js
└── mobile/
    ├── .env.example
    ├── App.js
    ├── app.json
    ├── babel.config.js
    ├── eas.json
    ├── index.js
    ├── package.json
    ├── assets/
    │   ├── adaptive-icon.png
    │   ├── icon.png
    │   └── splash.png
    └── src/
        ├── components/
        │   ├── AppHeader.js
        │   └── UI.js
        ├── context/
        │   └── AuthContext.js
        ├── navigation/
        │   └── RootNavigator.js
        ├── screens/
        │   ├── admin/
        │   │   ├── AdminContentScreen.js
        │   │   ├── AdminDashboardScreen.js
        │   │   └── AdminUsersScreen.js
        │   ├── auth/
        │   │   ├── ForgotPasswordScreen.js
        │   │   ├── LoginScreen.js
        │   │   ├── MentorRegisterScreen.js
        │   │   ├── RoleSelectionScreen.js
        │   │   ├── SplashWelcomeScreen.js
        │   │   └── StudentRegisterScreen.js
        │   ├── mentor/
        │   │   └── MentorDashboardScreen.js
        │   └── student/
        │       ├── CommunityScreen.js
        │       ├── DashboardScreen.js
        │       ├── InsightHubScreen.js
        │       ├── LearningTrackScreen.js
        │       ├── NotificationsScreen.js
        │       ├── OpportunitiesScreen.js
        │       ├── SessionsDiscoveryScreen.js
        │       ├── StudentProfileScreen.js
        │       └── TrackDetailScreen.js
        ├── services/
        │   ├── api.js
        │   ├── offlineDemoEngine.js
        │   └── skillmintService.js
        └── theme/
            └── theme.js
```

---

## 2. Demo Credentials (Development / Seeded Accounts)

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Student** | `student@skillmint.demo` | `Student@123` | Sindhu Sharma (50% React Native progress, 7-day streak, 680 XP) |
| **Mentor** | `mentor@skillmint.demo` | `Mentor@123` | Rahul Verma (Admin-approved volunteer mentor) |
| **Admin** | `admin@skillmint.demo` | `Admin@123` | Admin Coordinator (User approvals, content & moderation) |

Additional seeded accounts: `aarav@skillmint.demo` / `Student@123`, `diya@skillmint.demo` / `Student@123`, `sneha.mentor@skillmint.demo` / `Mentor@123`, and pending mentor `vikram.pending@skillmint.demo` / `Mentor@123`.

---

## 3. Environment Variables

### `backend/.env`
- `PORT=5000`
- `NODE_ENV=development`
- `MONGO_URI=mongodb://127.0.0.1:27017/skillmint`
- `USE_IN_MEMORY_DB_FALLBACK=true`
- `JWT_SECRET=<your-strong-secret-in-production>`
- `JWT_EXPIRES_IN=7d`
- `ALLOW_DEMO_ACCOUNTS=true`
- `APP_SHARE_BASE_URL=https://skillmint.app/session`

### `mobile/.env`
- `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api` (Android Emulator) or `http://<YOUR_LAN_IP>:5000/api` (Physical Android Device)

---

## 4. Setup & Run Commands

### Backend
```bash
cd backend
npm install
npm run seed -- --force
npm test
npm run dev
```

### Mobile App (Expo)
```bash
cd mobile
npm install
npx expo start --android
```

---

## 5. Building an Android APK (Expo EAS)

1. Install and log in to Expo EAS CLI:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Configure your Expo project ID in `mobile/app.json` (run `eas build:configure` inside `mobile/`).
3. Generate an installable Android APK (`preview` profile in `mobile/eas.json`):
   ```bash
   cd mobile
   eas build -p android --profile preview
   ```
   Or build locally with Android SDK / Gradle via Expo Prebuild:
   ```bash
   cd mobile
   npx expo prebuild --platform android
   cd android
   ./gradlew assembleRelease
   ```

---

## 6. Integrations & Known Limitations

- **GitHub Public Profile Sync**: Live integration via `https://api.github.com/users/:username` (public unauthenticated rate limit: 60 req/hr per IP; can be increased by adding a GitHub PAT in `backend/src/utils/integrations.js`).
- **Codolio Integration**: Codolio does not publish an official public developer API. The backend queries `https://api.codolio.com/github/profile?userKey=<username>` when requested and explicitly reports unavailability if blocked/unsupported, falling back to **Manual Entry** or **Demo Insights Mode** without fabricating live statistics.
- **Meeting Links & WhatsApp Sharing**: Mentors paste their Google Meet, Microsoft Teams, or Zoom URLs (auto-generation requires OAuth provider integration). Sharing opens the native Android Share sheet, copies to clipboard, or launches WhatsApp via `whatsapp://send?text=...`.
- **Forgot Password Email Delivery**: Records requests on the backend and informs the user that automated SMTP delivery requires configuring an SMTP/email provider (e.g., Nodemailer + SendGrid/SES).
- **Demo Opportunities & Hackathons**: All 24 seeded opportunities/hackathons are flagged `isDemoData: true` and clearly labeled as demonstration data in the UI.
