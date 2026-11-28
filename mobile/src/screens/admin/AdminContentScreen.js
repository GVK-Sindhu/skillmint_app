import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { Card, Chip, EmptyState, SectionHeader } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

export default function AdminContentScreen({ navigation }) {
  const { theme } = useAuth();
  const [reports, setReports] = useState([]);

  // Add Track form
  const [trackTitle, setTrackTitle] = useState('');
  const [trackCategory, setTrackCategory] = useState('Mobile');
  const [trackDesc, setTrackDesc] = useState('');

  // Publish Opportunity form
  const [oppTitle, setOppTitle] = useState('');
  const [oppOrg, setOppOrg] = useState('');
  const [oppType, setOppType] = useState('Internships');
  const [oppDeadline, setOppDeadline] = useState('2027-01-31');

  const loadReports = useCallback(async () => {
    try {
      const list = await skillmintService.getAdminReports();
      setReports(list || []);
    } catch {
      setReports([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [loadReports])
  );

  async function handleCreateTrack() {
    if (!trackTitle.trim() || !trackDesc.trim()) {
      Alert.alert('Missing Fields', 'Track title and description are required.');
      return;
    }
    await skillmintService.adminCreateTrack({
      title: trackTitle,
      category: trackCategory,
      description: trackDesc,
    });
    setTrackTitle('');
    setTrackDesc('');
    Alert.alert('Published', 'New learning track added to SkillMint.');
  }

  async function handleCreateOpp() {
    if (!oppTitle.trim() || !oppOrg.trim() || !oppDeadline.trim()) {
      Alert.alert('Missing Fields', 'Title, organization, and deadline are required.');
      return;
    }
    await skillmintService.adminCreateOpportunity({
      title: oppTitle,
      organization: oppOrg,
      type: oppType,
      deadline: oppDeadline,
      domain: 'Software Engineering',
    });
    setOppTitle('');
    setOppOrg('');
    Alert.alert('Published', `${oppType} entry published.`);
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="Content & Moderation"
        subtitle="Manage tracks, opportunities & reports"
        onProfilePress={() => navigation.navigate('StudentProfile')}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <SectionHeader title="Add Learning Track" />
        <Card>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
            placeholder="Track Title (e.g., Rust Systems)"
            placeholderTextColor={theme.secondaryText}
            value={trackTitle}
            onChangeText={setTrackTitle}
          />
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
            placeholder="Category (Mobile, Web, DSA, AI/ML)"
            placeholderTextColor={theme.secondaryText}
            value={trackCategory}
            onChangeText={setTrackCategory}
          />
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
            placeholder="Short Track Description"
            placeholderTextColor={theme.secondaryText}
            value={trackDesc}
            onChangeText={setTrackDesc}
          />
          <TouchableOpacity style={[styles.btn, { backgroundColor: theme.navy }]} onPress={handleCreateTrack}>
            <Text style={styles.btnText}>Add Learning Track</Text>
          </TouchableOpacity>
        </Card>

        <SectionHeader title="Publish Opportunity / Hackathon" />
        <Card>
          <View style={styles.chipRow}>
            {['Internships', 'Hackathons', 'Full-Time Jobs'].map((t) => (
              <Chip key={t} label={t} active={oppType === t} color={theme.mint} onPress={() => setOppType(t)} />
            ))}
          </View>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
            placeholder="Opportunity / Hackathon Title"
            placeholderTextColor={theme.secondaryText}
            value={oppTitle}
            onChangeText={setOppTitle}
          />
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
            placeholder="Organization Name"
            placeholderTextColor={theme.secondaryText}
            value={oppOrg}
            onChangeText={setOppOrg}
          />
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
            placeholder="Deadline (YYYY-MM-DD)"
            placeholderTextColor={theme.secondaryText}
            value={oppDeadline}
            onChangeText={setOppDeadline}
          />
          <TouchableOpacity style={[styles.btn, { backgroundColor: theme.mint }]} onPress={handleCreateOpp}>
            <Text style={styles.btnText}>Publish {oppType}</Text>
          </TouchableOpacity>
        </Card>

        <SectionHeader title={`Flagged Community Posts (${reports.length})`} />
        {reports.length === 0 ? (
          <EmptyState icon="shield-checkmark-outline" title="No Flagged Content" subtitle="All community discussions look clean." />
        ) : (
          reports.map((r) => (
            <Card key={r._id}>
              <Text style={[styles.repTitle, { color: theme.text }]}>{r.title}</Text>
              <Text style={[styles.repBody, { color: theme.secondaryText }]}>{r.content}</Text>
              <View style={styles.modBtns}>
                <TouchableOpacity
                  style={[styles.modBtn, { backgroundColor: theme.mint }]}
                  onPress={async () => {
                    await skillmintService.moderatePost(r._id, 'visible');
                    loadReports();
                  }}
                >
                  <Text style={styles.btnText}>Keep Visible</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modBtn, { backgroundColor: theme.danger }]}
                  onPress={async () => {
                    await skillmintService.moderatePost(r._id, 'hidden');
                    loadReports();
                  }}
                >
                  <Text style={styles.btnText}>Hide Post</Text>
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
  chipRow: { flexDirection: 'row', marginBottom: 10 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 10, height: 42, fontSize: 13.5, marginBottom: 10 },
  btn: { paddingVertical: 11, borderRadius: RADIUS.md, alignItems: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  repTitle: { fontSize: 14.5, fontWeight: '700' },
  repBody: { fontSize: 12.5, marginTop: 4 },
  modBtns: { flexDirection: 'row', gap: 10, marginTop: 10 },
  modBtn: { flex: 1, paddingVertical: 9, borderRadius: RADIUS.sm, alignItems: 'center' },
});
