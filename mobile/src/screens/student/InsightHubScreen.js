import React, { useCallback, useState } from 'react';
import {
  Alert,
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
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { BarChart, Card, LoadingView, SectionHeader } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

export default function InsightHubScreen({ navigation }) {
  const { theme } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Developer profile form
  const [editOpen, setEditOpen] = useState(false);
  const [github, setGithub] = useState('');
  const [leetcode, setLeetcode] = useState('');
  const [codechef, setCodechef] = useState('');
  const [codeforces, setCodeforces] = useState('');
  const [gfg, setGfg] = useState('');
  const [codolio, setCodolio] = useState('');
  const [manualEasy, setManualEasy] = useState('');
  const [manualMedium, setManualMedium] = useState('');
  const [manualHard, setManualHard] = useState('');

  // Achievement / Project modal
  const [achModal, setAchModal] = useState(false);
  const [achCategory, setAchCategory] = useState('Project');
  const [achTitle, setAchTitle] = useState('');
  const [achIssuer, setAchIssuer] = useState('');

  const [projModal, setProjModal] = useState(false);
  const [projTitle, setProjTitle] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [projTech, setProjTech] = useState('');
  const [projGithub, setProjGithub] = useState('');

  const loadInsights = useCallback(async () => {
    try {
      const res = await skillmintService.getInsights();
      setData(res);
      const cp = res.codingProfile || {};
      setGithub(cp.githubUsername || '');
      setLeetcode(cp.leetcodeUsername || '');
      setCodechef(cp.codechefUsername || '');
      setCodeforces(cp.codeforcesUsername || '');
      setGfg(cp.gfgUsername || '');
      setCodolio(cp.codolioProfileUrl || '');
      setManualEasy(String(cp.stats?.easySolved ?? 0));
      setManualMedium(String(cp.stats?.mediumSolved ?? 0));
      setManualHard(String(cp.stats?.hardSolved ?? 0));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadInsights();
    }, [loadInsights])
  );

  async function handleSyncGitHub() {
    if (!github.trim()) {
      Alert.alert('GitHub Username Missing', 'Enter your GitHub username in Developer Profiles first.');
      return;
    }
    try {
      const res = await skillmintService.syncGitHub(github.trim());
      Alert.alert('GitHub Synced', res.message);
      loadInsights();
    } catch (err) {
      Alert.alert('GitHub Sync', err.response?.data?.message || err.message);
    }
  }

  async function handleSyncCodolio() {
    try {
      const res = await skillmintService.syncCodolio(codolio.trim());
      Alert.alert(
        res.liveIntegrationSupported ? 'Codolio Synced' : 'Codolio Integration Status',
        res.message
      );
      loadInsights();
    } catch (err) {
      Alert.alert('Codolio Check', err.message || 'Unable to verify Codolio endpoint.');
    }
  }

  async function handleSaveProfiles(useDemo = false) {
    try {
      const e = Number(manualEasy || 0);
      const m = Number(manualMedium || 0);
      const h = Number(manualHard || 0);
      await skillmintService.saveCodingProfiles({
        githubUsername: github,
        leetcodeUsername: leetcode,
        codechefUsername: codechef,
        codeforcesUsername: codeforces,
        gfgUsername: gfg,
        codolioProfileUrl: codolio,
        ...(useDemo
          ? { useDemoInsights: true }
          : {
              manualStats: {
                easySolved: e,
                mediumSolved: m,
                hardSolved: h,
                totalProblemsSolved: e + m + h,
              },
            }),
      });
      setEditOpen(false);
      loadInsights();
    } catch (err) {
      Alert.alert('Save Failed', err.message || 'Could not update coding profile.');
    }
  }

  async function handleAddAchievement() {
    if (!achTitle.trim()) return;
    await skillmintService.addAchievement({
      category: achCategory,
      title: achTitle.trim(),
      issuerOrEvent: achIssuer.trim(),
      dateLabel: 'Nov 2026',
    });
    setAchTitle('');
    setAchIssuer('');
    setAchModal(false);
    loadInsights();
  }

  async function handleAddProject() {
    if (!projTitle.trim() || !projDesc.trim()) {
      Alert.alert('Missing Fields', 'Project title and description are required.');
      return;
    }
    await skillmintService.addProject({
      title: projTitle.trim(),
      description: projDesc.trim(),
      technologies: projTech,
      githubUrl: projGithub.trim(),
    });
    setProjTitle('');
    setProjDesc('');
    setProjTech('');
    setProjGithub('');
    setProjModal(false);
    loadInsights();
  }

  async function handleSharePortfolio() {
    const s = data?.shareSummary;
    if (!s) return;
    await Share.share({
      message: `${s.studentName} — SkillMint Developer Portfolio\n${s.college} (${s.branch})\nXP: ${s.xp} | Problems Solved: ${s.totalProblemsSolved} | Projects: ${s.projectsCount} | Achievements: ${s.achievementsCount}\nProfile: ${s.shareUrl}`,
    });
  }

  if (loading) return <LoadingView label="Loading Insight Hub..." />;

  const cp = data?.codingProfile || {};
  const stats = cp.stats || {};
  const platforms = stats.platforms || {};
  const gap = data?.skillGapAnalysis || {};

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="Insight Hub"
        subtitle="Developer Profile, Analytics & Skill Gap"
        onNotificationsPress={() => navigation.navigate('Notifications')}
        onProfilePress={() => navigation.navigate('StudentProfile')}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadInsights(); }} />}
      >
        {/* Codolio & Data Source Transparency Card */}
        <Card style={{ borderColor: theme.navy, borderWidth: 1 }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>Codolio & Developer Integrations</Text>
              <Text style={[styles.modePillText, { color: theme.mint }]}>
                Source: {cp.dataSourceMode === 'live_public_api' ? 'Live Public Data' : cp.dataSourceMode === 'manual_entry' ? 'Manual Entry' : 'Demo Insights Mode'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setEditOpen(!editOpen)}>
              <Text style={{ color: theme.navy, fontWeight: '700', fontSize: 13 }}>{editOpen ? 'Close' : 'Edit'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.noteText, { color: theme.secondaryText }]}>{cp.codolioSyncNote}</Text>

          <View style={styles.syncBtns}>
            <TouchableOpacity style={[styles.syncBtn, { backgroundColor: theme.navy }]} onPress={handleSyncCodolio}>
              <Ionicons name="sync" size={15} color="#FFFFFF" />
              <Text style={styles.syncBtnText}>Check Codolio</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.syncBtn, { backgroundColor: theme.mint }]} onPress={handleSyncGitHub}>
              <Ionicons name="logo-github" size={15} color="#FFFFFF" />
              <Text style={styles.syncBtnText}>Sync GitHub</Text>
            </TouchableOpacity>
          </View>

          {cp.githubStats?.isLiveSynced ? (
            <View style={[styles.ghBox, { backgroundColor: theme.surfaceAlt }]}>
              <Text style={[styles.ghTitle, { color: theme.text }]}>
                Live GitHub (@{cp.githubUsername}): {cp.githubStats.publicRepos} Public Repos  •  {cp.githubStats.followers} Followers
              </Text>
              {cp.githubStats.topLanguages?.length ? (
                <Text style={[styles.ghSub, { color: theme.secondaryText }]}>
                  Top Languages: {cp.githubStats.topLanguages.join(', ')}
                </Text>
              ) : null}
            </View>
          ) : null}

          {editOpen ? (
            <View style={styles.editForm}>
              {[
                ['Codolio Profile URL / Username', codolio, setCodolio],
                ['GitHub Username', github, setGithub],
                ['LeetCode Username', leetcode, setLeetcode],
                ['CodeChef Username', codechef, setCodechef],
                ['Codeforces Username', codeforces, setCodeforces],
                ['GeeksforGeeks Username', gfg, setGfg],
              ].map(([lbl, val, setter]) => (
                <View key={lbl} style={{ marginBottom: 8 }}>
                  <Text style={[styles.inputLabel, { color: theme.text }]}>{lbl}</Text>
                  <TextInput
                    style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                    value={val}
                    onChangeText={setter}
                    autoCapitalize="none"
                  />
                </View>
              ))}
              <Text style={[styles.inputLabel, { color: theme.text }]}>Manual Problem Counts (Easy / Medium / Hard)</Text>
              <View style={styles.tripleRow}>
                <TextInput
                  style={[styles.thirdInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                  value={manualEasy}
                  onChangeText={setManualEasy}
                  keyboardType="numeric"
                  placeholder="Easy"
                />
                <TextInput
                  style={[styles.thirdInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                  value={manualMedium}
                  onChangeText={setManualMedium}
                  keyboardType="numeric"
                  placeholder="Med"
                />
                <TextInput
                  style={[styles.thirdInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                  value={manualHard}
                  onChangeText={setManualHard}
                  keyboardType="numeric"
                  placeholder="Hard"
                />
              </View>
              <View style={styles.syncBtns}>
                <TouchableOpacity style={[styles.syncBtn, { backgroundColor: theme.navy }]} onPress={() => handleSaveProfiles(false)}>
                  <Text style={styles.syncBtnText}>Save Manual Stats</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.syncBtn, { backgroundColor: theme.warning }]} onPress={() => handleSaveProfiles(true)}>
                  <Text style={styles.syncBtnText}>Demo Insights Mode</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </Card>

        {/* Coding Analytics */}
        <SectionHeader title="Coding Analytics" />
        <Card>
          <View style={styles.diffRow}>
            <View style={styles.diffBox}>
              <Text style={[styles.diffVal, { color: theme.text }]}>{stats.totalProblemsSolved || 0}</Text>
              <Text style={[styles.diffLbl, { color: theme.secondaryText }]}>Total</Text>
            </View>
            <View style={styles.diffBox}>
              <Text style={[styles.diffVal, { color: theme.mint }]}>{stats.easySolved || 0}</Text>
              <Text style={[styles.diffLbl, { color: theme.secondaryText }]}>Easy</Text>
            </View>
            <View style={styles.diffBox}>
              <Text style={[styles.diffVal, { color: theme.warning }]}>{stats.mediumSolved || 0}</Text>
              <Text style={[styles.diffLbl, { color: theme.secondaryText }]}>Medium</Text>
            </View>
            <View style={styles.diffBox}>
              <Text style={[styles.diffVal, { color: theme.danger }]}>{stats.hardSolved || 0}</Text>
              <Text style={[styles.diffLbl, { color: theme.secondaryText }]}>Hard</Text>
            </View>
          </View>

          <Text style={[styles.subTitle, { color: theme.text }]}>Platform Breakdown</Text>
          <View style={styles.platGrid}>
            {[
              ['LeetCode', `${platforms.leetcode?.solved || 0} solved`, `Rating ${platforms.leetcode?.rating || '-'}`],
              ['CodeChef', `${platforms.codechef?.solved || 0} solved`, `Rating ${platforms.codechef?.rating || '-'}`],
              ['Codeforces', `${platforms.codeforces?.solved || 0} solved`, `Rating ${platforms.codeforces?.rating || '-'}`],
              ['GeeksforGeeks', `${platforms.gfg?.solved || 0} solved`, `Score ${platforms.gfg?.score || '-'}`],
            ].map(([name, val, rating]) => (
              <View key={name} style={[styles.platTile, { backgroundColor: theme.surfaceAlt }]}>
                <Text style={[styles.platName, { color: theme.navy }]}>{name}</Text>
                <Text style={[styles.platVal, { color: theme.text }]}>{val}</Text>
                <Text style={[styles.platSub, { color: theme.secondaryText }]}>{rating}</Text>
              </View>
            ))}
          </View>

          <Text style={[styles.subTitle, { color: theme.text, marginTop: 12 }]}>Weekly Coding Activity</Text>
          <BarChart
            data={(stats.weeklyCodingActivity || []).map((d) => ({ label: d.day, value: d.count }))}
            barColor={theme.navy}
          />
        </Card>

        {/* Skill Gap Analysis */}
        <SectionHeader title="Skill Gap Analysis" />
        <Card>
          <View style={[styles.disclaimerBox, { backgroundColor: theme.infoSoft }]}>
            <Ionicons name="analytics" size={16} color={theme.navy} />
            <Text style={[styles.disclaimerText, { color: theme.navy }]}>{gap.disclaimer}</Text>
          </View>
          <Text style={[styles.subTitle, { color: theme.mint }]}>Current Strengths</Text>
          {(gap.strengths || []).map((s, i) => (
            <Text key={i} style={[styles.bullet, { color: theme.text }]}>✓ {s}</Text>
          ))}
          <Text style={[styles.subTitle, { color: theme.warning, marginTop: 10 }]}>Needs Improvement</Text>
          {(gap.needsImprovement || []).map((s, i) => (
            <Text key={i} style={[styles.bullet, { color: theme.text }]}>• {s}</Text>
          ))}
          <Text style={[styles.subTitle, { color: theme.navy, marginTop: 10 }]}>Suggested Practice</Text>
          {(gap.suggestedCodingPractice || []).map((s, i) => (
            <Text key={i} style={[styles.bullet, { color: theme.secondaryText }]}>→ {s}</Text>
          ))}
        </Card>

        {/* Project Showcase */}
        <SectionHeader title="Project Showcase" actionLabel="+ Add Project" onAction={() => setProjModal(true)} />
        {(data?.projects || []).map((p) => (
          <Card key={p._id}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>{p.title}</Text>
            <Text style={[styles.noteText, { color: theme.secondaryText }]}>{p.description}</Text>
            <View style={styles.techRow}>
              {(p.technologies || []).map((t) => (
                <View key={t} style={[styles.techPill, { backgroundColor: theme.surfaceAlt }]}>
                  <Text style={{ color: theme.navy, fontSize: 11, fontWeight: '700' }}>{t}</Text>
                </View>
              ))}
            </View>
            {p.githubUrl ? <Text style={[styles.linkLine, { color: theme.mint }]}>{p.githubUrl}</Text> : null}
          </Card>
        ))}

        {/* Achievement Portfolio */}
        <SectionHeader
          title="Achievement Portfolio"
          actionLabel="+ Add"
          onAction={() => setAchModal(true)}
        />
        {(data?.achievements || []).map((a) => (
          <Card key={a._id} style={{ paddingVertical: 12 }}>
            <Text style={[styles.achCat, { color: theme.mint }]}>{a.category}  •  {a.dateLabel}</Text>
            <Text style={[styles.cardTitle, { color: theme.text }]}>{a.title}</Text>
            {a.issuerOrEvent ? <Text style={[styles.noteText, { color: theme.secondaryText }]}>{a.issuerOrEvent}</Text> : null}
          </Card>
        ))}

        <TouchableOpacity style={[styles.shareBtn, { backgroundColor: theme.navy }]} onPress={handleSharePortfolio}>
          <Ionicons name="share-social" size={18} color="#FFFFFF" />
          <Text style={styles.shareBtnText}>Share Achievement Summary</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Add Achievement Modal */}
      <Modal visible={achModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Add Achievement</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt, marginTop: 10 }]}
              placeholder="Title (e.g., SIH Finalist)"
              placeholderTextColor={theme.secondaryText}
              value={achTitle}
              onChangeText={setAchTitle}
            />
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt, marginTop: 8 }]}
              placeholder="Issuer / Event"
              placeholderTextColor={theme.secondaryText}
              value={achIssuer}
              onChangeText={setAchIssuer}
            />
            <View style={styles.syncBtns}>
              <TouchableOpacity style={[styles.syncBtn, { backgroundColor: theme.surfaceAlt }]} onPress={() => setAchModal(false)}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.syncBtn, { backgroundColor: theme.mint }]} onPress={handleAddAchievement}>
                <Text style={styles.syncBtnText}>Save (+30 XP)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Project Modal */}
      <Modal visible={projModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Showcase a Project</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt, marginTop: 10 }]}
              placeholder="Project Title"
              placeholderTextColor={theme.secondaryText}
              value={projTitle}
              onChangeText={setProjTitle}
            />
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt, marginTop: 8 }]}
              placeholder="Short Description"
              placeholderTextColor={theme.secondaryText}
              value={projDesc}
              onChangeText={setProjDesc}
            />
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt, marginTop: 8 }]}
              placeholder="Technologies (comma-separated)"
              placeholderTextColor={theme.secondaryText}
              value={projTech}
              onChangeText={setProjTech}
            />
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt, marginTop: 8 }]}
              placeholder="GitHub Repo URL"
              placeholderTextColor={theme.secondaryText}
              value={projGithub}
              onChangeText={setProjGithub}
              autoCapitalize="none"
            />
            <View style={styles.syncBtns}>
              <TouchableOpacity style={[styles.syncBtn, { backgroundColor: theme.surfaceAlt }]} onPress={() => setProjModal(false)}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.syncBtn, { backgroundColor: theme.navy }]} onPress={handleAddProject}>
                <Text style={styles.syncBtnText}>Publish (+60 XP)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  modePillText: { fontSize: 11.5, fontWeight: '800', marginTop: 2 },
  noteText: { fontSize: 12.5, marginTop: 5, lineHeight: 18 },
  syncBtns: { flexDirection: 'row', gap: 10, marginTop: 12 },
  syncBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: RADIUS.sm, gap: 6 },
  syncBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12.5 },
  ghBox: { padding: 10, borderRadius: RADIUS.sm, marginTop: 10 },
  ghTitle: { fontSize: 12.5, fontWeight: '700' },
  ghSub: { fontSize: 11.5, marginTop: 2 },
  editForm: { marginTop: 12, paddingTop: 12 },
  inputLabel: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 10, height: 42, fontSize: 13.5 },
  tripleRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  thirdInput: { flex: 1, borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 10, height: 40, fontSize: 13 },
  diffRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  diffBox: { alignItems: 'center', flex: 1 },
  diffVal: { fontSize: 20, fontWeight: '900' },
  diffLbl: { fontSize: 11.5, marginTop: 2 },
  subTitle: { fontSize: 13, fontWeight: '800', marginBottom: 8 },
  platGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  platTile: { width: '48%', padding: 10, borderRadius: RADIUS.md },
  platName: { fontSize: 12.5, fontWeight: '800' },
  platVal: { fontSize: 15, fontWeight: '800', marginTop: 3 },
  platSub: { fontSize: 11, marginTop: 2 },
  disclaimerBox: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: RADIUS.sm, gap: 8, marginBottom: 10 },
  disclaimerText: { fontSize: 11.5, flex: 1, lineHeight: 16 },
  bullet: { fontSize: 12.5, lineHeight: 20 },
  techRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  techPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.pill },
  linkLine: { fontSize: 12, marginTop: 6 },
  achCat: { fontSize: 11, fontWeight: '800', marginBottom: 2 },
  shareBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 13, borderRadius: RADIUS.md, gap: 8, marginTop: 6 },
  shareBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: RADIUS.lg, padding: 18 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
});
