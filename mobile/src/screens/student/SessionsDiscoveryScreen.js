import React, { useCallback, useState } from 'react';
import { Alert, Linking, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { Card, EmptyState, LoadingView, SectionHeader } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

export default function SessionsDiscoveryScreen({ navigation }) {
  const { user, theme } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [ses, men] = await Promise.all([
        skillmintService.getSessions(user.id),
        skillmintService.getMentors(),
      ]);
      setSessions(ses);
      setMentors(men);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user.id]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  async function handleToggleRegistration(ses) {
    try {
      if (ses.isRegistered) {
        await skillmintService.cancelSessionRegistration(ses._id, user.id);
        Alert.alert('Cancelled', 'Your session registration has been cancelled.');
      } else {
        await skillmintService.registerSession(ses._id, user.id);
        Alert.alert('Registered!', `You are registered for "${ses.title}". (+30 XP)`);
      }
      loadAll();
    } catch (err) {
      Alert.alert('Action Failed', err.response?.data?.message || err.message);
    }
  }

  if (loading) return <LoadingView label="Loading mentors and sessions..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="Mentors & Live Sessions"
        subtitle="Volunteer mentorship & peer learning"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadAll(); }} />}
      >
        <SectionHeader title="Volunteer Mentors" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {mentors.map((m) => (
            <Card key={m.id} style={styles.mentorCard}>
              <View style={[styles.mAvatar, { backgroundColor: theme.navy }]}>
                <Text style={styles.mAvatarText}>{m.avatarInitials || 'MN'}</Text>
              </View>
              <Text style={[styles.mName, { color: theme.text }]}>{m.fullName}</Text>
              <Text style={[styles.mBg, { color: theme.secondaryText }]} numberOfLines={2}>
                {m.background}
              </Text>
              <Text style={[styles.mExp, { color: theme.mint }]}>
                {(m.areasOfExpertise || []).slice(0, 3).join(' • ')}
              </Text>
              <Text style={[styles.mHelped, { color: theme.secondaryText }]}>
                {m.totalStudentsHelped || 0} students guided
              </Text>
            </Card>
          ))}
        </ScrollView>

        <SectionHeader title="Learning Sessions" />
        {sessions.length === 0 ? (
          <EmptyState icon="calendar-outline" title="No Sessions Scheduled" subtitle="Check back soon for new mentor workshops." />
        ) : (
          sessions.map((s) => (
            <Card key={s._id}>
              <View style={styles.sesHead}>
                <View style={[styles.pill, { backgroundColor: theme.infoSoft }]}>
                  <Text style={{ color: theme.navy, fontSize: 11, fontWeight: '700' }}>{s.domain}</Text>
                </View>
                <Text style={[styles.capText, { color: theme.secondaryText }]}>
                  {s.registeredCount}/{s.maxParticipants} seats • {s.status.toUpperCase()}
                </Text>
              </View>

              <Text style={[styles.sesTitle, { color: theme.text }]}>{s.title}</Text>
              <Text style={[styles.sesMentor, { color: theme.navy }]}>Mentor: {s.mentorName}</Text>
              <Text style={[styles.sesDesc, { color: theme.secondaryText }]}>{s.description}</Text>

              <View style={styles.timeRow}>
                <Ionicons name="calendar-outline" size={15} color={theme.mint} />
                <Text style={[styles.timeText, { color: theme.text }]}>
                  {s.date} at {s.startTime} ({s.durationMinutes} mins) • {s.meetingPlatform}
                </Text>
              </View>

              <View style={styles.btnRow}>
                {s.status === 'upcoming' ? (
                  <TouchableOpacity
                    style={[
                      styles.btn,
                      {
                        backgroundColor: s.isRegistered
                          ? theme.dangerSoft
                          : s.isFull
                          ? theme.surfaceAlt
                          : theme.navy,
                      },
                    ]}
                    disabled={!s.isRegistered && s.isFull}
                    onPress={() => handleToggleRegistration(s)}
                  >
                    <Text
                      style={{
                        color: s.isRegistered ? theme.danger : s.isFull ? theme.secondaryText : '#FFFFFF',
                        fontWeight: '700',
                        fontSize: 13,
                      }}
                    >
                      {s.isRegistered ? 'Cancel Registration' : s.isFull ? 'Session Full' : 'Register Free'}
                    </Text>
                  </TouchableOpacity>
                ) : null}

                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: theme.mint }]}
                  onPress={() => Linking.openURL(s.meetingUrl).catch(() => Alert.alert('Meeting URL', s.meetingUrl))}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>Join Meeting</Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  mentorCard: { width: 210, marginRight: 12 },
  mAvatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  mAvatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  mName: { fontSize: 15, fontWeight: '700' },
  mBg: { fontSize: 12, marginTop: 3 },
  mExp: { fontSize: 11.5, fontWeight: '700', marginTop: 6 },
  mHelped: { fontSize: 11, marginTop: 4 },
  sesHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.pill },
  capText: { fontSize: 11.5, fontWeight: '600' },
  sesTitle: { fontSize: 16, fontWeight: '700' },
  sesMentor: { fontSize: 12.5, fontWeight: '700', marginTop: 3 },
  sesDesc: { fontSize: 12.5, marginTop: 5, lineHeight: 18 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  timeText: { fontSize: 12.5, fontWeight: '600', flex: 1 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.sm, alignItems: 'center' },
});
