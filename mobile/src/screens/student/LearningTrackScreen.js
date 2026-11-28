import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { Card, Chip, EmptyState, LoadingView, ProgressBar } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

const CATEGORIES = ['All', 'Mobile', 'Web', 'DSA', 'Backend', 'AI/ML', 'Cloud', 'DevOps'];

export default function LearningTrackScreen({ navigation }) {
  const { theme } = useAuth();
  const [tracks, setTracks] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTracks = useCallback(async () => {
    try {
      const list = await skillmintService.getTracks({ category });
      setTracks(list);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category]);

  useFocusEffect(
    useCallback(() => {
      loadTracks();
    }, [loadTracks])
  );

  const filtered = tracks.filter(
    (t) =>
      !search.trim() ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <LoadingView label="Loading learning tracks..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="Learning Tracks"
        subtitle="Beginner → Intermediate → Advanced → Project Ready"
        onNotificationsPress={() => navigation.navigate('Notifications')}
        onProfilePress={() => navigation.navigate('StudentProfile')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadTracks(); }} />}
      >
        <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="search" size={18} color={theme.secondaryText} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search React Native, DSA, Cloud..."
            placeholderTextColor={theme.secondaryText}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipBar}>
          {CATEGORIES.map((c) => (
            <Chip key={c} label={c} active={category === c} color={theme.navy} onPress={() => setCategory(c)} />
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <EmptyState icon="book-outline" title="No Tracks Found" subtitle="Try another category or clear search." />
        ) : (
          filtered.map((track) => (
            <TouchableOpacity
              key={track._id}
              onPress={() => navigation.navigate('TrackDetail', { trackId: track._id, title: track.title })}
            >
              <Card>
                <View style={styles.topRow}>
                  <View style={[styles.iconBox, { backgroundColor: `${track.accentColor || theme.navy}18` }]}>
                    <Ionicons name={track.icon || 'code-slash'} size={22} color={track.accentColor || theme.navy} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <View style={styles.titleRow}>
                      <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                        {track.title}
                      </Text>
                      {track.isRecommended ? (
                        <View style={[styles.recPill, { backgroundColor: theme.mintSoft }]}>
                          <Text style={[styles.recText, { color: theme.mint }]}>Recommended</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={[styles.meta, { color: theme.secondaryText }]}>
                      {track.difficulty}  •  {track.estimatedDuration}  •  {track.totalModules} Modules
                    </Text>
                  </View>
                </View>

                <Text style={[styles.desc, { color: theme.secondaryText }]}>{track.description}</Text>

                {track.prerequisites?.length ? (
                  <Text style={[styles.prereq, { color: theme.secondaryText }]}>
                    Prerequisites: {track.prerequisites.join(', ')}
                  </Text>
                ) : null}

                <View style={styles.progRow}>
                  <Text style={[styles.stageText, { color: theme.navy }]}>Stage: {track.stage}</Text>
                  <Text style={[styles.pctText, { color: theme.mint }]}>
                    {track.completedModules}/{track.totalModules} ({track.progressPercentage}%)
                  </Text>
                </View>
                <ProgressBar percentage={track.progressPercentage} color={track.accentColor || theme.mint} />
              </Card>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 12,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14 },
  chipBar: { marginBottom: 14 },
  topRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  iconBox: { width: 44, height: 44, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  title: { fontSize: 16, fontWeight: '700', flex: 1 },
  recPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill },
  recText: { fontSize: 10, fontWeight: '800' },
  meta: { fontSize: 12, marginTop: 2 },
  desc: { fontSize: 13, lineHeight: 19, marginBottom: 6 },
  prereq: { fontSize: 11.5, marginBottom: 10 },
  progRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  stageText: { fontSize: 12, fontWeight: '700' },
  pctText: { fontSize: 12, fontWeight: '800' },
});
