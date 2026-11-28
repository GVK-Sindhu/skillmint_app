import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import axios from 'axios';
import { Platform } from 'react-native';

const TOKEN_KEY = 'skillmint_jwt_token';
const API_URL_KEY = 'skillmint_api_base_url';
const DEMO_MODE_KEY = 'skillmint_offline_demo_mode';

export function getDefaultApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5000/api';
  }
  return 'http://localhost:5000/api';
}

let cachedBaseUrl = getDefaultApiUrl();

export const apiClient = axios.create({
  baseURL: cachedBaseUrl,
  timeout: 7000,
  headers: { 'Content-Type': 'application/json' },
});

export async function initApiConfig() {
  try {
    const saved = await AsyncStorage.getItem(API_URL_KEY);
    if (saved) {
      cachedBaseUrl = saved;
      apiClient.defaults.baseURL = saved;
    }
  } catch {
    // keep default
  }
  return cachedBaseUrl;
}

export async function setApiBaseUrl(url) {
  const clean = String(url || '').trim().replace(/\/+$/, '');
  cachedBaseUrl = clean || getDefaultApiUrl();
  apiClient.defaults.baseURL = cachedBaseUrl;
  await AsyncStorage.setItem(API_URL_KEY, cachedBaseUrl);
  return cachedBaseUrl;
}

export function getCurrentApiBaseUrl() {
  return cachedBaseUrl;
}

export async function getStoredToken() {
  try {
    if (Platform.OS === 'web') {
      return await AsyncStorage.getItem(TOKEN_KEY);
    }
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return await AsyncStorage.getItem(TOKEN_KEY);
  }
}

export async function setStoredToken(token) {
  try {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(TOKEN_KEY, token);
      return;
    }
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  }
}

export async function clearStoredToken() {
  try {
    if (Platform.OS !== 'web') {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
}

export async function getOfflineDemoEnabled() {
  const val = await AsyncStorage.getItem(DEMO_MODE_KEY);
  return val === 'true';
}

export async function setOfflineDemoEnabled(enabled) {
  await AsyncStorage.setItem(DEMO_MODE_KEY, enabled ? 'true' : 'false');
}

apiClient.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
