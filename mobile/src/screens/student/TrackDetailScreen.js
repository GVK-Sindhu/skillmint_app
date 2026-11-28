import React, { useCallback, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { Card, LoadingView, ProgressBar } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

export default function TrackDetailScreen({ route, navigation }) {
  const { trackId, title } = route.params;
  const { theme } = useAuth();
  const [track, setTrack] = useState(null);
  const [modules, setModules] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [loading, setLoading] = useState(true);

  const loadDetail = useCallback(async () => {
    try {
      const res = await skillmintService.getTrackDetail(trackId);
      setTrack(res.track);
      setModules(res.modules);
      if (!expandedId && res.modules.length > 0) {
        const nextUnfinished = res.modules.find((m) => !m.isCompleted) || res.modules[0];
        setExpandedId(nextUnfinished._id);
      }
    } finally {
      setLoading(false);
    }
  }, [trackId]);

  useFocusEffect(
    useCallback(() => {
      loadDetail();
    }, [loadDetail])
  );

  async function handleToggleModule(moduleId) {
    try {
      const res = await skillmintService.toggleModule(trackId, moduleId);
      await loadDetail();
      if (res.isCompleted) {
        Alert.alert('Module Completed!', `Earned +50 SkillMint XP! Progress: ${res.progressPercentage}%`);
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not update module status.');
    }
  }

  async function handleSubmitQuiz(mod) {
    const selected = (mod.quiz || []).map((_, idx) => quizAnswers[`${mod._id}-${idx}`]);
    if (selected.some((v) => v === undefined)) {
      Alert.alert('Incomplete Quiz', 'Please select an answer for every question.');
      return;
    }
    try {
      const res = await skillmintService.submitModuleQuiz(trackId, mod._id, selected);
      await loadDetail();
      Alert.alert(
        res.passed ? 'Quiz Passed!' : 'Keep Practicing',
        `Score: ${res.score}/${res.total}. ${res.passed ? 'Module marked complete & +40 XP awarded!' : 'Review the objectives and try again.'}`
      );
    } catch (err) {
      Alert.alert('Quiz Error', err.message || 'Could not submit quiz.');
    }
  }

  if (loading) return <LoadingView label={`Loading ${title || 'track'}...`} />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title={track?.title || title}
        subtitle={`${track?.completedModules || 0}/${track?.totalModules || 0} Modules  •  ${track?.stage || 'Beginner'}`}
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={{ backgroundColor: theme.navy, borderWidth: 0 }}>
          <View style={styles.progHead}>
            <Text style={styles.progStage}>Skill Level: {track?.stage}</Text>
            <Text style={styles.progPct}>{track?.progressPercentage || 0}%</Text>
          </View>
          <ProgressBar percentage={track?.progressPercentage || 0} color={theme.mint} height={10} />
          <Text style={styles.trackDesc}>{track?.description}</Text>
        </Card>

        {modules.map((mod) => {
          const isOpen = expandedId === mod._id;
          return (
            <Card key={mod._id}>
              <TouchableOpacity
                style={styles.modHead}
                onPress={() => setExpandedId(isOpen ? null : mod._id)}
              >
                <TouchableOpacity onPress={() => handleToggleModule(mod._id)} style={{ marginRight: 10 }}>
                  <Ionicons
                    name={mod.isCompleted ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={mod.isCompleted ? theme.mint : theme.secondaryText}
                  />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.modTitle, { color: theme.text }]}>
                    Module {mod.order}: {mod.title}
                  </Text>
                  <Text style={[styles.modMeta, { color: theme.secondaryText }]}>
                    {mod.estimatedMinutes || 45} mins  •  {mod.isCompleted ? 'Completed' : 'In Progress'}
                  </Text>
                </View>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={theme.secondaryText} />
              </TouchableOpacity>

              {isOpen ? (
                <View style={[styles.modBody, { borderTopColor: theme.border }]}>
                  <Text style={[styles.summary, { color: theme.secondaryText }]}>{mod.summary}</Text>

                  <Text style={[styles.subHeading, { color: theme.text }]}>Learning Objectives</Text>
                  {(mod.objectives || []).map((obj, idx) => (
                    <Text key={idx} style={[styles.bullet, { color: theme.secondaryText }]}>
                      • {obj}
                    </Text>
                  ))}

                  <Text style={[styles.subHeading, { color: theme.text }]}>Curated Resources & Docs</Text>
                  {[...(mod.resources || []), ...(mod.documentationLinks || []).map((d) => ({ title: d.label, url: d.url, type: 'Docs' }))].map(
                    (res, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={[styles.linkRow, { backgroundColor: theme.surfaceAlt }]}
                        onPress={() => Linking.openURL(res.url).catch(() => {})}
                      >
                        <Ionicons name="link-outline" size={16} color={theme.navy} />
                        <Text style={[styles.linkText, { color: theme.navy }]} numberOfLines={1}>
                          {res.title} ({res.type || 'Link'})
                        </Text>
                        <Ionicons name="open-outline" size={14} color={theme.secondaryText} />
                      </TouchableOpacity>
                    )
                  )}

                  {mod.practicalAssignment ? (
                    <>
                      <Text style={[styles.subHeading, { color: theme.text }]}>Practical Assignment</Text>
                      <View style={[styles.assignBox, { backgroundColor: theme.mintSoft }]}>
                        <Text style={[styles.assignText, { color: theme.text }]}>{mod.practicalAssignment}</Text>
                      </View>
                    </>
                  ) : null}

                  {(mod.checklist || []).length > 0 ? (
                    <>
                      <Text style={[styles.subHeading, { color: theme.text }]}>Completion Checklist</Text>
                      {mod.checklist.map((item, idx) => (
                        <Text key={idx} style={[styles.bullet, { color: theme.secondaryText }]}>
                          [ ] {item}
                        </Text>
                      ))}
                    </>
                  ) : null}

                  {(mod.quiz || []).length > 0 ? (
                    <View style={styles.quizBox}>
                      <Text style={[styles.subHeading, { color: theme.navy }]}>Knowledge Check</Text>
                      {mod.quiz.map((q, qIdx) => (
                        <View key={qIdx} style={{ marginTop: 8 }}>
                          <Text style={[styles.qText, { color: theme.text }]}>
                            Q{qIdx + 1}. {q.question}
                          </Text>
                          {q.options.map((opt, oIdx) => {
                            const selected = quizAnswers[`${mod._id}-${qIdx}`] === oIdx;
                            return (
                              <TouchableOpacity
                                key={oIdx}
                                style={[
                                  styles.optBtn,
                                  {
                                    borderColor: selected ? theme.mint : theme.border,
                                    backgroundColor: selected ? theme.mintSoft : theme.surfaceAlt,
                                  },
                                ]}
                                onPress={() => setQuizAnswers((p) => ({ ...p, [`${mod._id}-${qIdx}`]: oIdx }))}
                              >
                                <Text style={{ color: theme.text, fontSize: 12.5 }}>{opt}</Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                      ))}
                      <TouchableOpacity
                        style={[styles.quizSubmit, { backgroundColor: theme.mint }]}
                        onPress={() => handleSubmitQuiz(mod)}
                      >
                        <Text style={styles.quizSubmitText}>Submit Knowledge Check</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  <TouchableOpacity
                    style={[
                      styles.completeBtn,
                      { backgroundColor: mod.isCompleted ? theme.surfaceAlt : theme.navy },
                    ]}
                    onPress={() => handleToggleModule(mod._id)}
                  >
                    <Text style={{ color: mod.isCompleted ? theme.text : '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                      {mod.isCompleted ? 'Mark as Incomplete' : 'Mark Module Completed (+50 XP)'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </Card>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  progHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progStage: { color: '#FFD700', fontWeight: '800', fontSize: 13 },
  progPct: { color: '#FFFFFF', fontWeight: '900', fontSize: 16 },
  trackDesc: { color: '#CBD5E1', fontSize: 12.5, marginTop: 10, lineHeight: 18 },
  modHead: { flexDirection: 'row', alignItems: 'center' },
  modTitle: { fontSize: 14.5, fontWeight: '700' },
  modMeta: { fontSize: 11.5, marginTop: 2 },
  modBody: { borderTopWidth: 1, marginTop: 12, paddingTop: 12 },
  summary: { fontSize: 13, lineHeight: 18 },
  subHeading: { fontSize: 13, fontWeight: '800', marginTop: 12, marginBottom: 5 },
  bullet: { fontSize: 12.5, lineHeight: 19, marginLeft: 4 },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 9,
    borderRadius: RADIUS.sm,
    marginBottom: 6,
    gap: 8,
  },
  linkText: { flex: 1, fontSize: 12.5, fontWeight: '600' },
  assignBox: { padding: 10, borderRadius: RADIUS.sm },
  assignText: { fontSize: 12.5, lineHeight: 18 },
  quizBox: { marginTop: 8 },
  qText: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  optBtn: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 9, marginBottom: 6 },
  quizSubmit: { paddingVertical: 10, borderRadius: RADIUS.sm, alignItems: 'center', marginTop: 6 },
  quizSubmitText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  completeBtn: { paddingVertical: 11, borderRadius: RADIUS.md, alignItems: 'center', marginTop: 12 },
});
