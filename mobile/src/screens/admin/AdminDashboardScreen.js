import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { BarChart, Card, LoadingView, SectionHeader, StatCard } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { SPACING } from '../../theme/theme';

export default function AdminDashboardScreen({ navigation }) {
  const { theme } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await skillmintService.getAdminOverview();
      setData(res);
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

  if (loading) return <LoadingView label="Loading Admin Overview..." />;

  const ov = data?.overview || {};
  const popular = data?.analytics?.popularTracks || [];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="Admin Console"
        subtitle="Platform Overview & Analytics"
        onNotificationsPress={() => navigation.navigate('Notifications')}
        onProfilePress={() => navigation.navigate('StudentProfile')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      >
        <SectionHeader title="Platform Statistics" />
        <View style={styles.grid}>
          <StatCard icon="school" label="Total Students" value={ov.totalStudents || 0} color={theme.mint} />
          <StatCard
            icon="people"
            label="Active Mentors"
            value={ov.activeMentors || 0}
            color={theme.navy}
            sublabel={`${ov.pendingMentors || 0} pending approval`}
          />
          <StatCard icon="videocam" label="Mentor Sessions" value={ov.totalSessions || 0} color={theme.info} />
          <StatCard icon="briefcase" label="Opportunities" value={ov.publishedOpportunities || 0} color="#D97706" />
          <StatCard icon="book" label="Learning Tracks" value={ov.learningTracks || 0} color="#7C3AED" />
          <StatCard icon="flag" label="Flagged Posts" value={ov.flaggedPosts || 0} color={theme.danger} />
        </View>

        <SectionHeader title="Student Engagement" />
        <Card>
          <Text style={[styles.engLine, { color: theme.text }]}>
            Active Learners: {ov.studentEngagement?.activeLearners || 0}
          </Text>
          <Text style={[styles.engLine, { color: theme.text }]}>
            Session Registrations: {ov.studentEngagement?.sessionRegistrations || 0}
          </Text>
          <Text style={[styles.engLine, { color: theme.text }]}>
            Opportunity Applications Tracked: {ov.studentEngagement?.applicationsSubmitted || 0}
          </Text>
        </Card>

        {popular.length > 0 ? (
          <>
            <SectionHeader title="Popular Learning Tracks (Learners)" />
            <Card>
              <BarChart
                data={popular.map((p) => ({ label: p.title.split(' ')[0], value: p.learners }))}
                barColor={theme.navy}
              />
            </Card>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  engLine: { fontSize: 13.5, fontWeight: '600', marginBottom: 6 },
});
