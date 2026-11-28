import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/UI';
import { getCurrentApiBaseUrl, setApiBaseUrl } from '../../services/api';
import { RADIUS, SPACING } from '../../theme/theme';

const DEMO_ACCOUNTS = [
  { role: 'Student', email: 'student@skillmint.demo', pass: 'Student@123', icon: 'school', color: '#4CAF50' },
  { role: 'Mentor', email: 'mentor@skillmint.demo', pass: 'Mentor@123', icon: 'people', color: '#1E3A6C' },
  { role: 'Admin', email: 'admin@skillmint.demo', pass: 'Admin@123', icon: 'shield-checkmark', color: '#D97706' },
];

export default function LoginScreen({ navigation }) {
  const { theme, login, loginWithDemoSandbox, isOfflineDemo, switchConnectionMode } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [apiUrlInput, setApiUrlInput] = useState(getCurrentApiBaseUrl());

  async function handleLogin(customEmail, customPassword) {
    const targetEmail = (customEmail ?? email).trim();
    const targetPassword = customPassword ?? password;

    if (!targetEmail || !targetEmail.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!targetPassword || targetPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      await login(targetEmail, targetPassword, rememberSession);
    } catch (err) {
      const isNetworkErr = !err.message || err.message.includes('Network Error') || err.message.includes('timeout');
      if (isNetworkErr) {
        Alert.alert(
          'Backend Unreachable',
          `Could not connect to ${getCurrentApiBaseUrl()}.\n\nWould you like to switch to Local Demo Sandbox mode (on-device demo database) or verify your API URL?`,
          [
            { text: 'Edit API URL', onPress: () => setShowServerConfig(true), style: 'cancel' },
            {
              text: 'Use Local Demo Sandbox',
              onPress: async () => {
                try {
                  await loginWithDemoSandbox(targetEmail, targetPassword);
                } catch (e2) {
                  setErrorMsg(e2.message);
                }
              },
            },
          ]
        );
      } else {
        setErrorMsg(err.message || 'Sign in failed.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveServerConfig() {
    const saved = await setApiBaseUrl(apiUrlInput);
    await switchConnectionMode(false);
    setShowServerConfig(false);
    Alert.alert('API Endpoint Updated', `Now connecting to:\n${saved}`);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.headerRow}>
            <View style={[styles.logoBadge, { backgroundColor: theme.navy }]}>
              <Ionicons name="sparkles" size={22} color={theme.gold} />
            </View>
            <View style={{ marginLeft: 12 }}>
              <Text style={[styles.title, { color: theme.text }]}>Welcome Back</Text>
              <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
                Sign in to continue your SkillMint journey
              </Text>
            </View>
          </View>

          <Card>
            {errorMsg ? (
              <View style={[styles.errorBox, { backgroundColor: theme.dangerSoft }]}>
                <Ionicons name="alert-circle" size={18} color={theme.danger} />
                <Text style={[styles.errorText, { color: theme.danger }]}>{errorMsg}</Text>
              </View>
            ) : null}

            <Text style={[styles.label, { color: theme.text }]}>Email Address</Text>
            <View style={[styles.inputWrap, { borderColor: theme.border, backgroundColor: theme.surfaceAlt }]}>
              <Ionicons name="mail-outline" size={18} color={theme.secondaryText} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="you@college.edu"
                placeholderTextColor={theme.secondaryText}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>

            <Text style={[styles.label, { color: theme.text }]}>Password</Text>
            <View style={[styles.inputWrap, { borderColor: theme.border, backgroundColor: theme.surfaceAlt }]}>
              <Ionicons name="lock-closed-outline" size={18} color={theme.secondaryText} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Enter your password"
                placeholderTextColor={theme.secondaryText}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={theme.secondaryText} />
              </TouchableOpacity>
            </View>

            <View style={styles.optionsRow}>
              <View style={styles.rememberRow}>
                <Switch
                  value={rememberSession}
                  onValueChange={setRememberSession}
                  trackColor={{ true: theme.mint, false: theme.border }}
                />
                <Text style={[styles.optionText, { color: theme.secondaryText }]}>Remember session</Text>
              </View>
              <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
                <Text style={[styles.forgotText, { color: theme.navy }]}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.loginBtn, { backgroundColor: theme.navy }]}
              onPress={() => handleLogin()}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.loginBtnText}>Sign In</Text>
              )}
            </TouchableOpacity>
          </Card>

          {/* Clearly marked Demo Login Section */}
          <Card style={{ borderColor: theme.mint, borderWidth: 1.5 }}>
            <View style={styles.demoHeader}>
              <Ionicons name="flask" size={18} color={theme.mint} />
              <Text style={[styles.demoTitle, { color: theme.text }]}>Demo Login (Seeded Accounts)</Text>
            </View>
            <Text style={[styles.demoSubtitle, { color: theme.secondaryText }]}>
              Tap any role below to fill credentials & test immediately. (Development/demo accounts only.)
            </Text>

            {DEMO_ACCOUNTS.map((acc) => (
              <TouchableOpacity
                key={acc.role}
                style={[styles.demoBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.border }]}
                onPress={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                  handleLogin(acc.email, acc.pass);
                }}
              >
                <View style={[styles.demoRoleIcon, { backgroundColor: `${acc.color}20` }]}>
                  <Ionicons name={acc.icon} size={18} color={acc.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.demoRoleName, { color: theme.text }]}>{acc.role} Demo</Text>
                  <Text style={[styles.demoCreds, { color: theme.secondaryText }]}>
                    {acc.email}  |  {acc.pass}
                  </Text>
                </View>
                <Ionicons name="log-in-outline" size={20} color={acc.color} />
              </TouchableOpacity>
            ))}
          </Card>

          {/* Backend / Local Sandbox Switch */}
          <TouchableOpacity onPress={() => setShowServerConfig(!showServerConfig)} style={styles.serverToggle}>
            <Ionicons name="server-outline" size={16} color={theme.secondaryText} />
            <Text style={[styles.serverToggleText, { color: theme.secondaryText }]}>
              {isOfflineDemo ? 'Mode: Local Demo Sandbox (Tap to configure API)' : `API: ${getCurrentApiBaseUrl()}`}
            </Text>
          </TouchableOpacity>

          {showServerConfig ? (
            <Card>
              <Text style={[styles.label, { color: theme.text }]}>Backend REST API URL</Text>
              <TextInput
                style={[styles.rawInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                value={apiUrlInput}
                onChangeText={setApiUrlInput}
                autoCapitalize="none"
                placeholder="http://10.0.2.2:5000/api"
                placeholderTextColor={theme.secondaryText}
              />
              <View style={styles.configBtns}>
                <TouchableOpacity style={[styles.smallBtn, { backgroundColor: theme.navy }]} onPress={handleSaveServerConfig}>
                  <Text style={styles.smallBtnText}>Use Live Backend</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.smallBtn, { backgroundColor: theme.mint }]}
                  onPress={async () => {
                    await switchConnectionMode(true);
                    setShowServerConfig(false);
                  }}
                >
                  <Text style={styles.smallBtnText}>Use Local Sandbox</Text>
                </TouchableOpacity>
              </View>
            </Card>
          ) : null}

          <TouchableOpacity onPress={() => navigation.navigate('RoleSelection')} style={styles.registerLink}>
            <Text style={{ color: theme.secondaryText }}>
              New to SkillMint? <Text style={{ color: theme.mint, fontWeight: '800' }}>Create Account</Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: SPACING.xl, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  logoBadge: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 23, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 2 },
  errorBox: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: RADIUS.sm, marginBottom: 12, gap: 8 },
  errorText: { fontSize: 12.5, fontWeight: '600', flex: 1 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6, marginTop: 8 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 8,
  },
  input: { flex: 1, marginLeft: 8, fontSize: 14 },
  rawInput: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, height: 44, fontSize: 13, marginBottom: 10 },
  optionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginVertical: 10 },
  rememberRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  optionText: { fontSize: 12.5 },
  forgotText: { fontSize: 12.5, fontWeight: '700' },
  loginBtn: { height: 48, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  loginBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  demoHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  demoTitle: { fontSize: 15, fontWeight: '800' },
  demoSubtitle: { fontSize: 12, marginTop: 4, marginBottom: 10, lineHeight: 17 },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginTop: 8,
  },
  demoRoleIcon: { width: 34, height: 34, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  demoRoleName: { fontSize: 13.5, fontWeight: '700' },
  demoCreds: { fontSize: 11.5, marginTop: 1 },
  serverToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 6 },
  serverToggleText: { fontSize: 11.5 },
  configBtns: { flexDirection: 'row', gap: 10 },
  smallBtn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.sm, alignItems: 'center' },
  smallBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12.5 },
  registerLink: { marginTop: 18, alignItems: 'center' },
});
