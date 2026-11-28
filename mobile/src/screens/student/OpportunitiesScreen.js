import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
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
import { Card, Chip, EmptyState, LoadingView } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

const TYPES = [
  'All',
  'Internships',
  'Full-Time Jobs',
  'Hackathons',
  'Coding Competitions',
  'Open-Source Programs',
  'Scholarships',
  'Student Developer Programs',
];

const WORK_MODES = ['All', 'Remote', 'Hybrid', 'On-site'];
const STATUSES = ['Interested', 'Saved', 'Applied', 'Assessment', 'Interview', 'Selected', 'Rejected'];

export default function OpportunitiesScreen({ navigation }) {
  const { theme } = useAuth();
  const [subTab, setSubTab] = useState('Discover'); // Discover | Hackathons | Tracker
  const [opportunities, setOpportunities] = useState([]);
  const [applications, setApplications] = useState([]);
  const [typeFilter, setTypeFilter] = useState('All');
  const [workMode, setWorkMode] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Tracker modal
  const [modalOpp, setModalOpp] = useState(null);
  const [statusInput, setStatusInput] = useState('Applied');
  const [dateInput, setDateInput] = useState(new Date().toISOString().slice(0, 10));
  const [notesInput, setNotesInput] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [opps, apps] = await Promise.all([
        skillmintService.getOpportunities({
          type: subTab === 'Hackathons' ? 'Hackathons' : typeFilter,
          workMode,
          search,
        }),
        skillmintService.getMyApplications(),
      ]);
      setOpportunities(opps);
      setApplications(apps);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [subTab, typeFilter, workMode, search]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  async function handleBookmark(oppId) {
    try {
      await skillmintService.toggleBookmark(oppId);
      loadData();
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not update bookmark.');
    }
  }

  function openTrackerModal(opp) {
    setModalOpp(opp);
    setStatusInput(opp.application?.status || 'Applied');
    setDateInput(opp.application?.appliedDate || new Date().toISOString().slice(0, 10));
    setNotesInput(opp.application?.notes || '');
  }

  async function saveApplication() {
    if (!modalOpp) return;
    try {
      await skillmintService.updateApplication(modalOpp._id, {
        status: statusInput,
        appliedDate: dateInput,
        notes: notesInput,
      });
      setModalOpp(null);
      loadData();
      Alert.alert('Application Updated', `Saved status "${statusInput}" for ${modalOpp.title}.`);
    } catch (err) {
      Alert.alert('Error', err.message || 'Could not save application.');
    }
  }

  if (loading) return <LoadingView label="Loading opportunities..." />;

  const displayed = subTab === 'Hackathons' ? opportunities.filter((o) => o.type === 'Hackathons') : opportunities;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="Opportunities"
        subtitle="Demo Internships, Hackathons & Application Tracker"
        onNotificationsPress={() => navigation.navigate('Notifications')}
        onProfilePress={() => navigation.navigate('StudentProfile')}
      />

      {/* Top segmented switcher */}
      <View style={[styles.segRow, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        {['Discover', 'Hackathons', 'Tracker'].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.segBtn, subTab === tab && { borderBottomColor: theme.mint, borderBottomWidth: 3 }]}
            onPress={() => setSubTab(tab)}
          >
            <Text style={[styles.segText, { color: subTab === tab ? theme.navy : theme.secondaryText }]}>
              {tab} {tab === 'Tracker' ? `(${applications.length})` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} />}
      >
        <View style={[styles.demoBanner, { backgroundColor: theme.warningSoft }]}>
          <Ionicons name="information-circle" size={16} color={theme.warning} />
          <Text style={[styles.demoBannerText, { color: theme.text }]}>
            Seeded demonstration opportunities — deadlines and packages are sample demo entries.
          </Text>
        </View>

        {subTab !== 'Tracker' ? (
          <>
            <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="search" size={18} color={theme.secondaryText} />
              <TextInput
                style={[styles.searchInput, { color: theme.text }]}
                placeholder="Search title, company, or skill..."
                placeholderTextColor={theme.secondaryText}
                value={search}
                onChangeText={setSearch}
              />
            </View>

            {subTab === 'Discover' ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipBar}>
                {TYPES.map((t) => (
                  <Chip key={t} label={t} active={typeFilter === t} color={theme.navy} onPress={() => setTypeFilter(t)} />
                ))}
              </ScrollView>
            ) : null}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipBar}>
              {WORK_MODES.map((m) => (
                <Chip key={m} label={m} active={workMode === m} color={theme.mint} onPress={() => setWorkMode(m)} />
              ))}
            </ScrollView>

            {displayed.length === 0 ? (
              <EmptyState icon="briefcase-outline" title="No Matching Opportunities" subtitle="Adjust your filters or search query." />
            ) : (
              displayed.map((opp) => (
                <Card key={opp._id}>
                  <View style={styles.cardTop}>
                    <View style={[styles.logoBox, { backgroundColor: theme.surfaceAlt }]}>
                      <Text style={[styles.logoText, { color: theme.navy }]}>{opp.logoText || 'SM'}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={[styles.oppTitle, { color: theme.text }]}>{opp.title}</Text>
                      <Text style={[styles.oppOrg, { color: theme.secondaryText }]}>{opp.organization}</Text>
                    </View>
                    <TouchableOpacity onPress={() => handleBookmark(opp._id)}>
                      <Ionicons
                        name={opp.isBookmarked ? 'bookmark' : 'bookmark-outline'}
                        size={22}
                        color={opp.isBookmarked ? theme.mint : theme.secondaryText}
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.tagRow}>
                    <View style={[styles.pill, { backgroundColor: theme.infoSoft }]}>
                      <Text style={[styles.pillText, { color: theme.navy }]}>{opp.type}</Text>
                    </View>
                    <View style={[styles.pill, { backgroundColor: theme.surfaceAlt }]}>
                      <Text style={[styles.pillText, { color: theme.secondaryText }]}>
                        {opp.workMode} • {opp.location}
                      </Text>
                    </View>
                    {opp.application ? (
                      <View style={[styles.pill, { backgroundColor: theme.mintSoft }]}>
                        <Text style={[styles.pillText, { color: theme.mint }]}>Status: {opp.application.status}</Text>
                      </View>
                    ) : null}
                  </View>

                  {opp.theme ? (
                    <Text style={[styles.hackInfo, { color: theme.navy }]}>
                      Theme: {opp.theme}  •  Team: {opp.teamSize}
                    </Text>
                  ) : null}

                  {(opp.problemStatements || []).length > 0 ? (
                    <Text style={[styles.probText, { color: theme.secondaryText }]}>
                      Problem Statements: {opp.problemStatements.join(' | ')}
                    </Text>
                  ) : null}

                  <Text style={[styles.metaLine, { color: theme.secondaryText }]}>
                    Skills: {(opp.requiredSkills || []).join(', ')}
                  </Text>
                  <Text style={[styles.metaLine, { color: theme.secondaryText }]}>
                    Eligibility: {opp.eligibility}  •  Deadline: {opp.deadline}
                  </Text>
                  <Text style={[styles.stipend, { color: theme.mint }]}>{opp.stipendOrPackage}</Text>

                  <View style={styles.btnRow}>
                    <TouchableOpacity
                      style={[styles.applyBtn, { backgroundColor: theme.navy }]}
                      onPress={() => openTrackerModal(opp)}
                    >
                      <Text style={styles.applyBtnText}>
                        {opp.application ? 'Update Application' : 'Apply / Track'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              ))
            )}
          </>
        ) : (
          <>
            {applications.length === 0 ? (
              <EmptyState
                icon="clipboard-outline"
                title="No Tracked Applications Yet"
                subtitle="Tap Apply / Track on any internship or hackathon to track its progress."
              />
            ) : (
              applications.map((app) => (
                <Card key={app._id}>
                  <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.oppTitle, { color: theme.text }]}>{app.opportunityId?.title}</Text>
                      <Text style={[styles.oppOrg, { color: theme.secondaryText }]}>
                        {app.opportunityId?.organization}  •  {app.opportunityId?.type}
                      </Text>
                    </View>
                    <View style={[styles.pill, { backgroundColor: theme.mintSoft }]}>
                      <Text style={[styles.pillText, { color: theme.mint }]}>{app.status}</Text>
                    </View>
                  </View>
                  {app.appliedDate ? (
                    <Text style={[styles.metaLine, { color: theme.secondaryText, marginTop: 6 }]}>
                      Date: {app.appliedDate}
                    </Text>
                  ) : null}
                  {app.notes ? (
                    <Text style={[styles.metaLine, { color: theme.text, marginTop: 4 }]}>Notes: {app.notes}</Text>
                  ) : null}
                  <TouchableOpacity
                    style={[styles.applyBtn, { backgroundColor: theme.navy, marginTop: 10 }]}
                    onPress={() => openTrackerModal({ ...app.opportunityId, application: app })}
                  >
                    <Text style={styles.applyBtnText}>Edit Status & Notes</Text>
                  </TouchableOpacity>
                </Card>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Application Tracker Modal */}
      <Modal visible={!!modalOpp} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Track Application</Text>
            <Text style={[styles.modalSub, { color: theme.secondaryText }]}>{modalOpp?.title}</Text>

            <Text style={[styles.fieldLabel, { color: theme.text }]}>Status</Text>
            <View style={styles.statusWrap}>
              {STATUSES.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[
                    styles.statusChip,
                    { backgroundColor: statusInput === s ? theme.mint : theme.surfaceAlt },
                  ]}
                  onPress={() => setStatusInput(s)}
                >
                  <Text style={{ color: statusInput === s ? '#FFFFFF' : theme.text, fontSize: 12, fontWeight: '700' }}>
                    {s}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: theme.text }]}>Application Date (YYYY-MM-DD)</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
              value={dateInput}
              onChangeText={setDateInput}
            />

            <Text style={[styles.fieldLabel, { color: theme.text }]}>Personal Notes</Text>
            <TextInput
              style={[styles.textArea, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
              value={notesInput}
              onChangeText={setNotesInput}
              placeholder="Referral contact, assessment link, prep notes..."
              placeholderTextColor={theme.secondaryText}
              multiline
            />

            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: theme.surfaceAlt }]}
                onPress={() => setModalOpp(null)}
              >
                <Text style={{ color: theme.text, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: theme.navy }]} onPress={saveApplication}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save</Text>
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
  segRow: { flexDirection: 'row', borderBottomWidth: 1 },
  segBtn: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  segText: { fontSize: 13.5, fontWeight: '700' },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  demoBanner: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: RADIUS.sm, marginBottom: 12, gap: 8 },
  demoBannerText: { fontSize: 11.5, flex: 1 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    height: 44,
    marginBottom: 10,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14 },
  chipBar: { marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  logoBox: { width: 42, height: 42, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 13, fontWeight: '800' },
  oppTitle: { fontSize: 15, fontWeight: '700' },
  oppOrg: { fontSize: 12.5, marginTop: 2 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10, marginBottom: 8 },
  pill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.pill },
  pillText: { fontSize: 11, fontWeight: '700' },
  hackInfo: { fontSize: 12.5, fontWeight: '700', marginBottom: 4 },
  probText: { fontSize: 12, marginBottom: 6, lineHeight: 17 },
  metaLine: { fontSize: 12, marginTop: 2 },
  stipend: { fontSize: 13, fontWeight: '800', marginTop: 6 },
  btnRow: { marginTop: 12 },
  applyBtn: { paddingVertical: 10, borderRadius: RADIUS.md, alignItems: 'center' },
  applyBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: RADIUS.lg, padding: 18 },
  modalTitle: { fontSize: 18, fontWeight: '800' },
  modalSub: { fontSize: 13, marginTop: 2, marginBottom: 12 },
  fieldLabel: { fontSize: 12.5, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  statusWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  statusChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.pill },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 10, height: 42, fontSize: 13.5 },
  textArea: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 10, minHeight: 74, fontSize: 13.5, textAlignVertical: 'top' },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalBtn: { flex: 1, paddingVertical: 11, borderRadius: RADIUS.md, alignItems: 'center' },
});
