import React, { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { BarChart, Card, EmptyState, LoadingView, ProgressBar, SectionHeader, StatCard } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

function getTimeGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardScreen({ navigation }) {
  const { user, theme } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const dash = await skillmintService.getStudentDashboard(user);
      setData(dash);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not load dashboard.');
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

  if (loading) return <LoadingView label="Loading your growth dashboard..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title={`${getTimeGreeting()}, ${data?.firstName || user?.fullName?.split(' ')[0] || 'Student'}!`}
        subtitle="LEARN → PRACTICE → ENHANCE → COLLABORATE → APPLY → ACHIEVE"
        unreadCount={data?.unreadNotifications || 0}
        onNotificationsPress={() => navigation.navigate('Notifications')}
        onProfilePress={() => navigation.navigate('StudentProfile')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadDashboard();
            }}
          />
        }
      >
        {error ? (
          <EmptyState icon="cloud-offline-outline" title="Dashboard Unavailable" subtitle={error} actionLabel="Retry" onAction={loadDashboard} />
        ) : null}

        {/* Streak & SkillMint XP Banner */}
        <Card style={[styles.streakCard, { backgroundColor: theme.navy }]}>
          <View style={styles.streakRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.streakLabel}>CURRENT LEARNING STREAK</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 8 }}>
                <Ionicons name="flame" size={26} color={theme.gold} />
                <Text style={styles.streakNum}>{data?.streakDays || 1} Days</Text>
              </View>
              <Text style={styles.xpSub}>
                SkillMint XP: {data?.xp || 0} pts  •  {(data?.badges || []).length} Badges Earned
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.communityBtn, { backgroundColor: theme.mint }]}
              onPress={() => navigation.navigate('Community')}
            >
              <Ionicons name="chatbubbles" size={16} color="#FFFFFF" />
              <Text style={styles.communityBtnText}>Community</Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Growth Overview */}
        <SectionHeader title="Growth Overview" />
        <View style={styles.statGrid}>
          <StatCard
            icon="checkmark-done-circle"
            label="Skills Completed"
            value={data?.growthOverview?.skillsCompleted ?? 0}
            color={theme.mint}
            sublabel="Modules finished"
          />
          <StatCard
            icon="time"
            label="Learning Hours"
            value={`${data?.growthOverview?.learningHours ?? 0}h`}
            color={theme.info}
          />
          <StatCard
            icon="code-slash"
            label="Problems Solved"
            value={data?.growthOverview?.codingProblemsSolved ?? 0}
            color="#7C3AED"
            sublabel={data?.growthOverview?.codingDataMode === 'demo_insights' ? 'Demo stats' : 'Tracked'}
          />
          <StatCard
            icon="layers"
            label="Active Tracks"
            value={data?.growthOverview?.activeLearningTracks ?? 0}
            color={theme.navy}
          />
          <StatCard
            icon="briefcase"
            label="Applications Sent"
            value={data?.growthOverview?.applicationsSubmitted ?? 0}
            color="#D97706"
          />
          <StatCard
            icon="ribbon"
            label="SkillMint Badges"
            value={(data?.badges || []).length}
            color={theme.mint}
          />
        </View>

        {/* Quick Actions */}
        <SectionHeader title="Quick Actions" />
        <View style={styles.quickGrid}>
          {[
            ['Explore Paths', 'book', theme.mint, () => navigation.navigate('LearningTrack')],
            ['Find a Mentor', 'people', theme.navy, () => navigation.navigate('SessionsDiscovery')],
            ['Opportunities', 'briefcase', '#D97706', () => navigation.navigate('Opportunities')],
            ['Coding Insights', 'analytics', '#7C3AED', () => navigation.navigate('InsightHub')],
          ].map(([label, icon, color, onPress]) => (
            <TouchableOpacity
              key={label}
              onPress={onPress}
              style={[styles.quickBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={[styles.quickIcon, { backgroundColor: `${color}18` }]}>
                <Ionicons name={icon} size={20} color={color} />
              </View>
              <Text style={[styles.quickLabel, { color: theme.text }]} numberOfLines={1}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Continue Learning */}
        <SectionHeader
          title="Continue Learning"
          actionLabel="All Tracks"
          onAction={() => navigation.navigate('LearningTrack')}
        />
        {(data?.continueLearning || []).length === 0 ? (
          <EmptyState
            icon="book-outline"
            title="Start Your First Track"
            subtitle="Explore React Native, Full Stack Web, DSA, or AI/ML."
            actionLabel="Browse Learning Tracks"
            onAction={() => navigation.navigate('LearningTrack')}
          />
        ) : (
          (data?.continueLearning || []).map((track) => (
            <Card key={track._id}>
              <View style={styles.trackHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.trackTitle, { color: theme.text }]}>{track.title}</Text>
                  <Text style={[styles.trackMeta, { color: theme.secondaryText }]}>
                    {track.completedModules}/{track.totalModules} modules  •  Stage: {track.stage}
                  </Text>
                </View>
                <Text style={[styles.pctText, { color: theme.mint }]}>{track.progressPercentage}%</Text>
              </View>
              <ProgressBar percentage={track.progressPercentage} color={track.accentColor || theme.mint} />
              <Text style={[styles.nextLesson, { color: theme.secondaryText }]}>
                Next: {track.nextLesson}
              </Text>
              <TouchableOpacity
                style={[styles.continueBtn, { backgroundColor: theme.navy }]}
                onPress={() => navigation.navigate('TrackDetail', { trackId: track._id, title: track.title })}
              >
                <Text style={styles.continueBtnText}>Continue Learning</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </Card>
          ))
        )}

        {/* Weekly Activity */}
        <SectionHeader title="Weekly Activity (Learning Hours)" />
        <Card>
          <BarChart
            data={(data?.weeklyActivity || []).map((d) => ({ label: d.day, value: d.hours }))}
            barColor={theme.mint}
          />
          <Text style={[styles.chartNote, { color: theme.secondaryText }]}>
            Tracks daily study hours, coding practice, and completed tasks.
          </Text>
        </Card>

        {/* Upcoming Mentor Sessions */}
        <SectionHeader
          title="Upcoming Mentor Sessions"
          actionLabel="Find Mentors"
          onAction={() => navigation.navigate('SessionsDiscovery')}
        />
        {(data?.upcomingSessions || []).map((ses) => (
          <Card key={ses._id}>
            <View style={styles.sesRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.sesTopic, { color: theme.text }]}>{ses.title}</Text>
                <Text style={[styles.sesMeta, { color: theme.secondaryText }]}>
                  Mentor: {ses.mentorName}  •  {ses.date} at {ses.startTime}
                </Text>
                <Text style={[styles.sesMeta, { color: theme.mint, marginTop: 2 }]}>
                  {ses.meetingPlatform}  •  Free Volunteer Session
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.joinBtn, { backgroundColor: ses.isRegistered ? theme.mint : theme.navy }]}
                onPress={() => {
                  if (ses.meetingUrl) {
                    Linking.openURL(ses.meetingUrl).catch(() =>
                      Alert.alert('Meeting Link', ses.meetingUrl)
                    );
                  }
                }}
              >
                <Text style={styles.joinBtnText}>Join</Text>
              </TouchableOpacity>
            </View>
          </Card>
        ))}

        {/* Recommended For You */}
        <SectionHeader title="Recommended For You" />
        {(data?.recommendedForYou?.opportunities || []).slice(0, 3).map((opp) => (
          <TouchableOpacity key={opp._id} onPress={() => navigation.navigate('Opportunities')}>
            <Card style={styles.recCard}>
              <View style={[styles.orgBadge, { backgroundColor: theme.surfaceAlt }]}>
                <Text style={[styles.orgText, { color: theme.navy }]}>{opp.logoText || 'SM'}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[styles.recTitle, { color: theme.text }]} numberOfLines={1}>
                  {opp.title}
                </Text>
                <Text style={[styles.recSub, { color: theme.secondaryText }]}>
                  {opp.organization}  •  {opp.type}  •  Due {opp.deadline}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.secondaryText} />
            </Card>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  streakCard: { borderWidth: 0 },
  streakRow: { flexDirection: 'row', alignItems: 'center' },
  streakLabel: { color: '#CBD5E1', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },
  streakNum: { color: '#FFFFFF', fontSize: 22, fontWeight: '900' },
  xpSub: { color: '#E2E8F0', fontSize: 12, marginTop: 4 },
  communityBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
    gap: 5,
  },
  communityBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 },
  quickBtn: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: 10,
  },
  quickIcon: { width: 34, height: 34, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center', marginRight: 9 },
  quickLabel: { fontSize: 12.5, fontWeight: '700', flex: 1 },
  trackHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  trackTitle: { fontSize: 15.5, fontWeight: '700' },
  trackMeta: { fontSize: 12, marginTop: 2 },
  pctText: { fontSize: 16, fontWeight: '800', marginLeft: 8 },
  nextLesson: { fontSize: 12, marginTop: 8, marginBottom: 10 },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    gap: 6,
  },
  continueBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  chartNote: { fontSize: 11.5, marginTop: 10, textAlign: 'center' },
  sesRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sesTopic: { fontSize: 14.5, fontWeight: '700' },
  sesMeta: { fontSize: 12, marginTop: 3 },
  joinBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.sm },
  joinBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12.5 },
  recCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  orgBadge: { width: 40, height: 40, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  orgText: { fontSize: 13, fontWeight: '800' },
  recTitle: { fontSize: 14, fontWeight: '700' },
  recSub: { fontSize: 11.5, marginTop: 2 },
});
