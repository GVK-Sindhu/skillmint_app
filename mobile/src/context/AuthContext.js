import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  apiClient,
  clearStoredToken,
  getOfflineDemoEnabled,
  getStoredToken,
  initApiConfig,
  setOfflineDemoEnabled,
  setStoredToken,
} from '../services/api';
import { loadSandbox, saveSandbox } from '../services/offlineDemoEngine';
import { DARK_THEME, LIGHT_THEME } from '../theme/theme';

const USER_CACHE_KEY = 'skillmint_cached_user';
const REMEMBER_KEY = 'skillmint_remember_session';
const THEME_KEY = 'skillmint_theme_mode';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOfflineDemo, setIsOfflineDemo] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const theme = darkMode ? DARK_THEME : LIGHT_THEME;

  useEffect(() => {
    bootstrap();
  }, []);

  async function bootstrap() {
    try {
      await initApiConfig();
      const savedTheme = await AsyncStorage.getItem(THEME_KEY);
      if (savedTheme === 'dark') setDarkMode(true);

      const remember = await AsyncStorage.getItem(REMEMBER_KEY);
      const offlineFlag = await getOfflineDemoEnabled();
      setIsOfflineDemo(offlineFlag);

      if (remember === 'false') {
        await clearStoredToken();
        setIsLoading(false);
        return;
      }

      const token = await getStoredToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      if (offlineFlag || token.startsWith('sandbox-')) {
        const cached = await AsyncStorage.getItem(USER_CACHE_KEY);
        if (cached) setUser(JSON.parse(cached));
        setIsLoading(false);
        return;
      }

      const res = await apiClient.get('/auth/me');
      if (res.data?.user) {
        setUser(res.data.user);
        await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(res.data.user));
      }
    } catch {
      const cached = await AsyncStorage.getItem(USER_CACHE_KEY);
      const offlineFlag = await getOfflineDemoEnabled();
      if (offlineFlag && cached) {
        setUser(JSON.parse(cached));
      } else {
        await clearStoredToken();
      }
    } finally {
      setIsLoading(false);
    }
  }

  async function toggleDarkMode() {
    const next = !darkMode;
    setDarkMode(next);
    await AsyncStorage.setItem(THEME_KEY, next ? 'dark' : 'light');
  }

  async function login(email, password, remember = true) {
    await AsyncStorage.setItem(REMEMBER_KEY, remember ? 'true' : 'false');
    const offlineMode = await getOfflineDemoEnabled();

    if (!offlineMode) {
      try {
        const res = await apiClient.post('/auth/login', { email, password });
        await setStoredToken(res.data.token);
        await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(res.data.user));
        setIsOfflineDemo(false);
        setUser(res.data.user);
        return { user: res.data.user, mode: 'live' };
      } catch (err) {
        // If server returned an HTTP error (wrong password, suspended, etc.), throw immediately!
        if (err.response) {
          throw new Error(err.response.data?.message || 'Login failed.');
        }
        // Network unreachable: only allow sandbox fallback for seeded demo accounts if user confirms or auto-detect
        throw err;
      }
    }

    // Local Demo Sandbox login
    const db = await loadSandbox();
    const found = db.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!found) {
      throw new Error('Invalid email or password in Local Demo Sandbox.');
    }
    await setStoredToken(`sandbox-${found.id}`);
    await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(found));
    setIsOfflineDemo(true);
    setUser(found);
    return { user: found, mode: 'sandbox' };
  }

  async function loginWithDemoSandbox(email, password) {
    await setOfflineDemoEnabled(true);
    setIsOfflineDemo(true);
    return login(email, password, true);
  }

  async function switchConnectionMode(useOfflineSandbox) {
    await setOfflineDemoEnabled(useOfflineSandbox);
    setIsOfflineDemo(useOfflineSandbox);
  }

  async function registerStudent(payload) {
    const offlineMode = await getOfflineDemoEnabled();
    if (!offlineMode) {
      try {
        const res = await apiClient.post('/auth/register/student', payload);
        await setStoredToken(res.data.token);
        await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(res.data.user));
        setUser(res.data.user);
        return res.data.user;
      } catch (err) {
        if (err.response) throw new Error(err.response.data?.message || 'Registration failed.');
        throw err;
      }
    }

    const db = await loadSandbox();
    if (db.users.some((u) => u.email.toLowerCase() === payload.email.trim().toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }
    const newUser = {
      id: `stu-${Date.now()}`,
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      role: 'student',
      status: 'active',
      avatarInitials: payload.fullName.trim().slice(0, 2).toUpperCase(),
      profile: {
        collegeName: payload.collegeName,
        branch: payload.branch,
        graduationYear: Number(payload.graduationYear),
        currentYear: payload.currentYear,
        technicalInterests: payload.technicalInterests || ['React Native'],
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
        badges: [],
        bookmarkedOpportunityIds: [],
      },
    };
    db.users.push(newUser);
    await saveSandbox(db);
    await setStoredToken(`sandbox-${newUser.id}`);
    await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(newUser));
    setUser(newUser);
    return newUser;
  }

  async function registerMentor(payload) {
    const offlineMode = await getOfflineDemoEnabled();
    if (!offlineMode) {
      try {
        const res = await apiClient.post('/auth/register/mentor', payload);
        await setStoredToken(res.data.token);
        await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(res.data.user));
        setUser(res.data.user);
        return res.data;
      } catch (err) {
        if (err.response) throw new Error(err.response.data?.message || 'Registration failed.');
        throw err;
      }
    }

    const db = await loadSandbox();
    if (db.users.some((u) => u.email.toLowerCase() === payload.email.trim().toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }
    const newMentor = {
      id: `men-${Date.now()}`,
      fullName: payload.fullName.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      role: 'mentor',
      status: 'active',
      avatarInitials: payload.fullName.trim().slice(0, 2).toUpperCase(),
      profile: {
        background: payload.background,
        areasOfExpertise: payload.areasOfExpertise || ['DSA'],
        experienceYears: payload.experienceYears,
        shortIntro: payload.shortIntro,
        githubUrl: payload.githubUrl || '',
        linkedinUrl: payload.linkedinUrl || '',
        approvalStatus: 'pending',
        totalStudentsHelped: 0,
      },
    };
    db.users.push(newMentor);
    await saveSandbox(db);
    await setStoredToken(`sandbox-${newMentor.id}`);
    await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(newMentor));
    setUser(newMentor);
    return { user: newMentor, message: 'Mentor account created. Admin approval required before creating sessions.' };
  }

  async function refreshUser() {
    if (isOfflineDemo) {
      const db = await loadSandbox();
      const fresh = db.users.find((u) => u.id === user?.id);
      if (fresh) {
        setUser(fresh);
        await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(fresh));
      }
      return;
    }
    const res = await apiClient.get('/auth/me');
    if (res.data?.user) {
      setUser(res.data.user);
      await AsyncStorage.setItem(USER_CACHE_KEY, JSON.stringify(res.data.user));
    }
  }

  async function logout() {
    await clearStoredToken();
    await AsyncStorage.removeItem(USER_CACHE_KEY);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isLoading,
        isOfflineDemo,
        darkMode,
        theme,
        toggleDarkMode,
        login,
        loginWithDemoSandbox,
        switchConnectionMode,
        registerStudent,
        registerMentor,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
