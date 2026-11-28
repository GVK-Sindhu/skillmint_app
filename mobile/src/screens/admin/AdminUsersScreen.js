import React, { useCallback, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { Card, LoadingView, SectionHeader } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

export default function AdminUsersScreen({ navigation }) {
  const { theme } = useAuth();
  const [students, setStudents] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await skillmintService.getAdminUsers();
      setStudents(res.students || []);
      setMentors(res.mentors || []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleMentorApproval(userId, approvalStatus) {
    await skillmintService.setMentorApproval(userId, approvalStatus);
    Alert.alert('Updated', `Mentor status updated to ${approvalStatus}.`);
    load();
  }

  async function handleToggleSuspend(user) {
    const next = user.status === 'suspended' ? 'active' : 'suspended';
    await skillmintService.setUserStatus(user._id, next);
    load();
  }

  if (loading) return <LoadingView label="Loading users..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="User Management"
        subtitle="Approve mentors & manage accounts"
        onProfilePress={() => navigation.navigate('StudentProfile')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <SectionHeader title={`Mentors (${mentors.length})`} />
        {mentors.map((m) => {
          const status = m.profile?.approvalStatus || 'pending';
          return (
            <Card key={m._id}>
              <View style={styles.topRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: theme.text }]}>{m.fullName}</Text>
                  <Text style={[styles.email, { color: theme.secondaryText }]}>{m.email}</Text>
                  <Text style={[styles.meta, { color: theme.navy }]}>
                    {m.profile?.background}  •  {m.profile?.experienceYears}
                  </Text>
                </View>
                <View
                  style={[
                    styles.pill,
                    {
                      backgroundColor:
                        status === 'approved' ? theme.mintSoft : status === 'rejected' ? theme.dangerSoft : theme.warningSoft,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: status === 'approved' ? theme.mint : status === 'rejected' ? theme.danger : theme.warning,
                      fontSize: 11,
                      fontWeight: '800',
                    }}
                  >
                    {status.toUpperCase()}
                  </Text>
                </View>
              </View>

              <View style={styles.btnRow}>
                {status !== 'approved' ? (
                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: theme.mint }]}
                    onPress={() => handleMentorApproval(m._id, 'approved')}
                  >
                    <Text style={styles.btnText}>Approve</Text>
                  </TouchableOpacity>
                ) : null}
                {status !== 'rejected' ? (
                  <TouchableOpacity
                    style={[styles.btn, { backgroundColor: theme.danger }]}
                    onPress={() => handleMentorApproval(m._id, 'rejected')}
                  >
                    <Text style={styles.btnText}>Reject</Text>
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: theme.surfaceAlt }]}
                  onPress={() => handleToggleSuspend(m)}
                >
                  <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12 }}>
                    {m.status === 'suspended' ? 'Activate' : 'Suspend'}
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
          );
        })}

        <SectionHeader title={`Students (${students.length})`} />
        {students.map((s) => (
          <Card key={s._id}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: theme.text }]}>{s.fullName}</Text>
                <Text style={[styles.email, { color: theme.secondaryText }]}>{s.email}</Text>
                <Text style={[styles.meta, { color: theme.secondaryText }]}>
                  {s.profile?.collegeName} • {s.profile?.xp || 0} XP
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.smallBtn, { backgroundColor: s.status === 'suspended' ? theme.mintSoft : theme.dangerSoft }]}
                onPress={() => handleToggleSuspend(s)}
              >
                <Text style={{ color: s.status === 'suspended' ? theme.mint : theme.danger, fontWeight: '700', fontSize: 12 }}>
                  {s.status === 'suspended' ? 'Activate' : 'Suspend'}
                </Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 15, fontWeight: '700' },
  email: { fontSize: 12, marginTop: 1 },
  meta: { fontSize: 12, marginTop: 4 },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.pill },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  btn: { flex: 1, paddingVertical: 9, borderRadius: RADIUS.sm, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  smallBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADIUS.sm },
});
