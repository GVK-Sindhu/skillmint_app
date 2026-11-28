import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/UI';
import { apiClient, getOfflineDemoEnabled } from '../../services/api';
import { RADIUS, SPACING } from '../../theme/theme';

export default function ForgotPasswordScreen({ navigation }) {
  const { theme } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  async function handleReset() {
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    setErrorMessage('');
    setStatusMessage('');
    setLoading(true);
    try {
      if (await getOfflineDemoEnabled()) {
        setStatusMessage(
          'Local Demo Sandbox is active. Automated email reset is not available offline — use the seeded demo accounts on the Login screen.'
        );
      } else {
        const res = await apiClient.post('/auth/forgot-password', { email });
        setStatusMessage(res.data.message);
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Could not submit reset request.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Reset Password</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
          Enter your registered SkillMint email address to submit a password reset request.
        </Text>

        <Card>
          <Text style={[styles.label, { color: theme.text }]}>Email Address</Text>
          <TextInput
            style={[styles.input, { borderColor: theme.border, backgroundColor: theme.surfaceAlt, color: theme.text }]}
            value={email}
            onChangeText={setEmail}
            placeholder="you@college.edu"
            placeholderTextColor={theme.secondaryText}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          {errorMessage ? <Text style={[styles.feedback, { color: theme.danger }]}>{errorMessage}</Text> : null}
          {statusMessage ? (
            <View style={[styles.infoBox, { backgroundColor: theme.infoSoft }]}>
              <Text style={[styles.infoText, { color: theme.navy }]}>{statusMessage}</Text>
            </View>
          ) : null}

          <TouchableOpacity style={[styles.btn, { backgroundColor: theme.navy }]} onPress={handleReset} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.btnText}>Submit Request</Text>}
          </TouchableOpacity>
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: SPACING.xl },
  backBtn: { marginBottom: 14, width: 36, height: 36, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800' },
  subtitle: { fontSize: 13.5, marginTop: 6, marginBottom: 18, lineHeight: 19 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, height: 46, fontSize: 14, marginBottom: 12 },
  feedback: { fontSize: 13, marginBottom: 10 },
  infoBox: { padding: 12, borderRadius: RADIUS.md, marginBottom: 12 },
  infoText: { fontSize: 12.5, lineHeight: 18 },
  btn: { height: 46, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
