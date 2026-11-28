import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { RADIUS, SPACING } from '../../theme/theme';

const JOURNEY = ['LEARN', 'PRACTICE', 'ENHANCE', 'COLLABORATE', 'APPLY', 'ACHIEVE'];

export default function SplashWelcomeScreen({ navigation }) {
  const { theme } = useAuth();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.navyDark }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <View style={[styles.logoBox, { backgroundColor: theme.mint }]}>
            <Ionicons name="sparkles" size={38} color="#FFFFFF" />
          </View>
          <Text style={styles.brand}>SkillMint</Text>
          <Text style={styles.tagline}>Learn. Build. Grow. Get Hired.</Text>
          <Text style={styles.subtitle}>
            Your student-centric technical growth, volunteer mentorship, coding insight, and career opportunity ecosystem.
          </Text>
        </View>

        <View style={styles.journeyCard}>
          <Text style={styles.journeyHeader}>THE SKILLMINT JOURNEY</Text>
          <View style={styles.journeyGrid}>
            {JOURNEY.map((step, idx) => (
              <View key={step} style={styles.stepPill}>
                <Text style={styles.stepNum}>{idx + 1}</Text>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.highlights}>
          {[
            ['Structured Learning Tracks', 'Modules, assignments, quizzes & XP progression'],
            ['Unified Insight Hub', 'Developer profiles, GitHub sync, analytics & skill gaps'],
            ['Volunteer Mentorship', 'Live sessions, Q&A community & shareable invites'],
            ['Curated Opportunities', 'Internships, hackathons & application status tracker'],
          ].map(([title, desc]) => (
            <View key={title} style={styles.highlightRow}>
              <Ionicons name="checkmark-circle" size={20} color={theme.mint} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.highlightTitle}>{title}</Text>
                <Text style={styles.highlightDesc}>{desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, { backgroundColor: theme.mint }]}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.primaryBtnText}>Sign In to SkillMint</Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          onPress={() => navigation.navigate('RoleSelection')}
        >
          <Text style={styles.secondaryBtnText}>Create a New Account</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: SPACING.xl, flexGrow: 1, justifyContent: 'center' },
  hero: { alignItems: 'center', marginBottom: 24 },
  logoBox: {
    width: 74,
    height: 74,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  brand: { fontSize: 34, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.5 },
  tagline: { fontSize: 15, fontWeight: '700', color: '#FFD700', marginTop: 4 },
  subtitle: {
    fontSize: 13.5,
    color: '#CBD5E1',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
  },
  journeyCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  journeyHeader: { fontSize: 11, fontWeight: '800', color: '#94A3B8', letterSpacing: 1, marginBottom: 10 },
  journeyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  stepNum: { color: '#FFD700', fontWeight: '800', fontSize: 11, marginRight: 5 },
  stepText: { color: '#FFFFFF', fontWeight: '700', fontSize: 11 },
  highlights: { marginBottom: 24, gap: 12 },
  highlightRow: { flexDirection: 'row', alignItems: 'flex-start' },
  highlightTitle: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  highlightDesc: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: RADIUS.md,
    gap: 8,
    marginBottom: 12,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  secondaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
