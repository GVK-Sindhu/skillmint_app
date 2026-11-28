import React, { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { Card, Chip, EmptyState, LoadingView, SectionHeader, StatCard } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

const PLATFORMS = ['Google Meet', 'Microsoft Teams', 'Zoom', 'Other'];

export default function MentorDashboardScreen({ navigation }) {
  const { user, theme } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Create session modal
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [domain, setDomain] = useState('React Native');
  const [objectives, setObjectives] = useState('');
  const [date, setDate] = useState('2026-12-12');
  const [startTime, setStartTime] = useState('6:00 PM');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [maxParticipants, setMaxParticipants] = useState('30');
  const [platform, setPlatform] = useState('Google Meet');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Participants modal
  const [participantsSession, setParticipantsSession] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await skillmintService.getMentorDashboard(user);
      setData(res);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  async function handleCreateSession() {
    if (!title.trim() || !description.trim() || !domain.trim() || !date.trim() || !startTime.trim() || !meetingUrl.trim()) {
      Alert.alert('Missing Fields', 'Please complete all required session details and paste a valid meeting URL.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await skillmintService.createSession(
        {
          title,
          description,
          domain,
          learningObjectives: objectives.split('\n').filter(Boolean),
          date,
          startTime,
          durationMinutes: Number(durationMinutes || 60),
          maxParticipants: Number(maxParticipants || 30),
          meetingPlatform: platform,
          meetingUrl,
        },
        user
      );
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      setObjectives('');
      setMeetingUrl('');
      await loadDashboard();
      Alert.alert('Session Created!', 'Would you like to share the invitation now?', [
        { text: 'Later', style: 'cancel' },
        { text: 'Share Invite', onPress: () => Share.share({ message: created.invitationText }) },
      ]);
    } catch (err) {
      Alert.alert('Cannot Create Session', err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyInvite(ses) {
    await Clipboard.setStringAsync(ses.invitationText);
    Alert.alert('Copied', 'Session invitation text & link copied to clipboard.');
  }

  async function handleNativeShare(ses) {
    await Share.share({ message: ses.invitationText });
  }

  async function handleWhatsAppShare(ses) {
    const waUrl = `whatsapp://send?text=${encodeURIComponent(ses.invitationText)}`;
    const supported = await Linking.canOpenURL(waUrl);
    if (supported) {
      await Linking.openURL(waUrl);
    } else {
      await Share.share({ message: ses.invitationText });
    }
  }

  if (loading) return <LoadingView label="Loading Mentor Dashboard..." />;

  const stats = data?.stats || {};
  const isApproved = stats.approvalStatus === 'approved';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="Mentor Hub"
        subtitle={`Volunteer Mentor  •  ${user?.fullName}`}
        onNotificationsPress={() => navigation.navigate('Notifications')}
        onProfilePress={() => navigation.navigate('StudentProfile')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadDashboard(); }} />}
      >
        {!isApproved ? (
          <Card style={{ backgroundColor: theme.warningSoft, borderColor: theme.warning }}>
            <Text style={[styles.warnTitle, { color: theme.warning }]}>
              Approval Status: {(stats.approvalStatus || 'pending').toUpperCase()}
            </Text>
            <Text style={[styles.warnText, { color: theme.text }]}>
              Your mentor account must be approved by an Admin before you can publish public sessions.
            </Text>
          </Card>
        ) : (
          <TouchableOpacity style={[styles.createBtn, { backgroundColor: theme.mint }]} onPress={() => setCreateOpen(true)}>
            <Ionicons name="add-circle" size={20} color="#FFFFFF" />
            <Text style={styles.createBtnText}>Create Free Volunteer Session</Text>
          </TouchableOpacity>
        )}

        <View style={styles.statGrid}>
          <StatCard icon="people" label="Students Helped" value={stats.totalStudentsHelped || 0} color={theme.mint} />
          <StatCard icon="calendar" label="Upcoming Sessions" value={stats.upcomingSessions || 0} color={theme.navy} />
          <StatCard icon="checkmark-done" label="Completed" value={stats.completedSessions || 0} color={theme.info} />
          <StatCard icon="ticket" label="Registrations" value={stats.totalRegistrations || 0} color="#D97706" />
        </View>

        <Card>
          <Text style={[styles.expTitle, { color: theme.text }]}>Areas of Expertise</Text>
          <View style={styles.expRow}>
            {(stats.areasOfExpertise || []).map((e) => (
              <Chip key={e} label={e} active color={theme.navy} />
            ))}
          </View>
        </Card>

        <SectionHeader title="Your Learning Sessions" />
        {(data?.sessions || []).length === 0 ? (
          <EmptyState icon="videocam-outline" title="No Sessions Yet" subtitle="Create your first volunteer session to help students." />
        ) : (
          data.sessions.map((ses) => (
            <Card key={ses._id}>
              <View style={styles.sesTop}>
                <View style={[styles.pill, { backgroundColor: ses.status === 'upcoming' ? theme.mintSoft : theme.surfaceAlt }]}>
                  <Text style={{ color: ses.status === 'upcoming' ? theme.mint : theme.secondaryText, fontSize: 11, fontWeight: '800' }}>
                    {ses.status.toUpperCase()}
                  </Text>
                </View>
                <Text style={{ color: theme.secondaryText, fontSize: 12, fontWeight: '600' }}>
                  {ses.registeredCount}/{ses.maxParticipants} registered
                </Text>
              </View>

              <Text style={[styles.sesTitle, { color: theme.text }]}>{ses.title}</Text>
              <Text style={[styles.sesMeta, { color: theme.secondaryText }]}>
                {ses.domain}  •  {ses.date} at {ses.startTime} ({ses.durationMinutes}m)  •  {ses.meetingPlatform}
              </Text>

              <View style={styles.shareRow}>
                <TouchableOpacity style={[styles.shareChip, { backgroundColor: theme.surfaceAlt }]} onPress={() => handleCopyInvite(ses)}>
                  <Ionicons name="copy-outline" size={14} color={theme.navy} />
                  <Text style={[styles.shareChipText, { color: theme.navy }]}>Copy Link</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.shareChip, { backgroundColor: theme.infoSoft }]} onPress={() => handleNativeShare(ses)}>
                  <Ionicons name="share-social-outline" size={14} color={theme.navy} />
                  <Text style={[styles.shareChipText, { color: theme.navy }]}>Share Invite</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.shareChip, { backgroundColor: theme.mintSoft }]} onPress={() => handleWhatsAppShare(ses)}>
                  <Ionicons name="logo-whatsapp" size={14} color={theme.mint} />
                  <Text style={[styles.shareChipText, { color: theme.mint }]}>WhatsApp</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.actBtn, { backgroundColor: theme.navy }]}
                  onPress={() => setParticipantsSession(ses)}
                >
                  <Text style={styles.actBtnText}>Participants ({ses.registeredCount})</Text>
                </TouchableOpacity>
                {ses.status === 'upcoming' ? (
                  <TouchableOpacity
                    style={[styles.actBtn, { backgroundColor: theme.mint }]}
                    onPress={async () => {
                      await skillmintService.updateSessionStatus(ses._id, 'completed');
                      loadDashboard();
                    }}
                  >
                    <Text style={styles.actBtnText}>Mark Completed</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      {/* Create Session Modal */}
      <Modal visible={createOpen} animationType="slide">
        <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
          <AppHeader title="Create Volunteer Session" showBack onBack={() => setCreateOpen(false)} />
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <Card>
              {[
                ['Session Title *', title, setTitle, 'e.g., Introduction to React Native'],
                ['Technical Domain *', domain, setDomain, 'e.g., React Native, DSA, Python'],
                ['Date (YYYY-MM-DD) *', date, setDate, '2026-12-12'],
                ['Start Time *', startTime, setStartTime, '6:00 PM'],
                ['Duration (minutes)', durationMinutes, setDurationMinutes, '60', 'numeric'],
                ['Max Participants', maxParticipants, setMaxParticipants, '30', 'numeric'],
              ].map(([lbl, val, setter, ph, kb]) => (
                <View key={lbl} style={{ marginBottom: 10 }}>
                  <Text style={[styles.label, { color: theme.text }]}>{lbl}</Text>
                  <TextInput
                    style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                    value={val}
                    onChangeText={setter}
                    placeholder={ph}
                    placeholderTextColor={theme.secondaryText}
                    keyboardType={kb || 'default'}
                  />
                </View>
              ))}

              <Text style={[styles.label, { color: theme.text }]}>Meeting Platform</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {PLATFORMS.map((p) => (
                  <Chip key={p} label={p} active={platform === p} color={theme.navy} onPress={() => setPlatform(p)} />
                ))}
              </ScrollView>

              <Text style={[styles.label, { color: theme.text }]}>Meeting Room URL * (Paste your Meet/Teams/Zoom link)</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt, marginBottom: 10 }]}
                value={meetingUrl}
                onChangeText={setMeetingUrl}
                placeholder="https://meet.google.com/xxx-xxxx-xxx"
                placeholderTextColor={theme.secondaryText}
                autoCapitalize="none"
              />

              <Text style={[styles.label, { color: theme.text }]}>Description *</Text>
              <TextInput
                style={[styles.textArea, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt, marginBottom: 10 }]}
                value={description}
                onChangeText={setDescription}
                placeholder="What will students learn in this session?"
                placeholderTextColor={theme.secondaryText}
                multiline
              />

              <Text style={[styles.label, { color: theme.text }]}>Learning Objectives (one per line)</Text>
              <TextInput
                style={[styles.textArea, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                value={objectives}
                onChangeText={setObjectives}
                placeholder={'Understand core concepts\nBuild a live demo'}
                placeholderTextColor={theme.secondaryText}
                multiline
              />

              <TouchableOpacity
                style={[styles.createBtn, { backgroundColor: theme.navy, marginTop: 16 }]}
                onPress={handleCreateSession}
                disabled={submitting}
              >
                <Text style={styles.createBtnText}>{submitting ? 'Publishing...' : 'Publish Volunteer Session'}</Text>
              </TouchableOpacity>
            </Card>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Participants Modal */}
      <Modal visible={!!participantsSession} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.surface }]}>
            <Text style={[styles.sesTitle, { color: theme.text }]}>Registered Participants</Text>
            <Text style={[styles.sesMeta, { color: theme.secondaryText, marginBottom: 10 }]}>
              {participantsSession?.title}
            </Text>
            {(participantsSession?.participants || []).length === 0 ? (
              <Text style={{ color: theme.secondaryText, marginVertical: 12 }}>No students registered yet.</Text>
            ) : (
              (participantsSession?.participants || []).map((p, idx) => (
                <View key={idx} style={[styles.partRow, { borderBottomColor: theme.border }]}>
                  <Text style={{ color: theme.text, fontWeight: '700' }}>{p.fullName}</Text>
                  <Text style={{ color: theme.secondaryText, fontSize: 12 }}>{p.email}</Text>
                </View>
              ))
            )}
            <TouchableOpacity
              style={[styles.actBtn, { backgroundColor: theme.navy, marginTop: 14 }]}
              onPress={() => setParticipantsSession(null)}
            >
              <Text style={styles.actBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  warnTitle: { fontSize: 14, fontWeight: '800' },
  warnText: { fontSize: 12.5, marginTop: 4, lineHeight: 18 },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    gap: 8,
    marginBottom: 14,
  },
  createBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  expTitle: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  expRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sesTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.pill },
  sesTitle: { fontSize: 15.5, fontWeight: '700' },
  sesMeta: { fontSize: 12, marginTop: 3 },
  shareRow: { flexDirection: 'row', gap: 6, marginTop: 10, flexWrap: 'wrap' },
  shareChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 6, borderRadius: RADIUS.sm, gap: 4 },
  shareChipText: { fontSize: 11.5, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actBtn: { flex: 1, paddingVertical: 10, borderRadius: RADIUS.sm, alignItems: 'center' },
  actBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12.5 },
  label: { fontSize: 12.5, fontWeight: '700', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 10, height: 42, fontSize: 13.5 },
  textArea: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 10, minHeight: 74, fontSize: 13.5, textAlignVertical: 'top' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: RADIUS.lg, padding: 18 },
  partRow: { paddingVertical: 8, borderBottomWidth: 1 },
});
