import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { Card, SectionHeader } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { getCurrentApiBaseUrl, setApiBaseUrl } from '../../services/api';
import { RADIUS, SPACING } from '../../theme/theme';

export default function StudentProfileScreen({ navigation }) {
  const { user, theme, darkMode, toggleDarkMode, logout, refreshUser, isOfflineDemo, switchConnectionMode } = useAuth();
  const profile = user?.profile || {};

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [collegeName, setCollegeName] = useState(profile.collegeName || '');
  const [branch, setBranch] = useState(profile.branch || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [apiUrl, setApiUrl] = useState(getCurrentApiBaseUrl());
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await skillmintService.updateProfile({ fullName, collegeName, branch, bio });
      await refreshUser();
      Alert.alert('Profile Updated', 'Your SkillMint profile has been saved.');
    } catch (err) {
      Alert.alert('Update Failed', err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="Profile & Settings"
        subtitle={user?.email}
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={{ alignItems: 'center', paddingVertical: 20 }}>
          <View style={[styles.avatar, { backgroundColor: theme.navy }]}>
            <Text style={styles.avatarText}>{user?.avatarInitials || 'SM'}</Text>
          </View>
          <Text style={[styles.name, { color: theme.text }]}>{user?.fullName}</Text>
          <Text style={[styles.roleTag, { color: theme.mint }]}>
            {user?.role?.toUpperCase()}  •  {profile.xp || 0} XP  •  {profile.streakDays || 1} Day Streak
          </Text>
        </Card>

        {(profile.badges || []).length > 0 ? (
          <>
            <SectionHeader title="Earned Badges" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
              {profile.badges.map((b) => (
                <Card key={b.id} style={styles.badgeCard}>
                  <Ionicons name={b.icon || 'ribbon'} size={24} color={theme.gold} />
                  <Text style={[styles.badgeName, { color: theme.text }]}>{b.name}</Text>
                  <Text style={[styles.badgeDesc, { color: theme.secondaryText }]}>{b.description}</Text>
                </Card>
              ))}
            </ScrollView>
          </>
        ) : null}

        {user?.role === 'student' ? (
          <>
            <SectionHeader title="Edit Student Profile" />
            <Card>
              <Text style={[styles.label, { color: theme.text }]}>Full Name</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                value={fullName}
                onChangeText={setFullName}
              />
              <Text style={[styles.label, { color: theme.text }]}>College</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                value={collegeName}
                onChangeText={setCollegeName}
              />
              <Text style={[styles.label, { color: theme.text }]}>Branch</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                value={branch}
                onChangeText={setBranch}
              />
              <Text style={[styles.label, { color: theme.text }]}>Bio</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                value={bio}
                onChangeText={setBio}
              />
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: theme.navy }]}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Profile Changes'}</Text>
              </TouchableOpacity>
            </Card>
          </>
        ) : null}

        <SectionHeader title="Preferences & Connection" />
        <Card>
          <View style={styles.prefRow}>
            <Text style={[styles.prefLabel, { color: theme.text }]}>Dark Mode</Text>
            <Switch value={darkMode} onValueChange={toggleDarkMode} trackColor={{ true: theme.mint, false: theme.border }} />
          </View>
          <View style={[styles.prefRow, { marginTop: 12 }]}>
            <Text style={[styles.prefLabel, { color: theme.text }]}>Local Demo Sandbox Mode</Text>
            <Switch
              value={isOfflineDemo}
              onValueChange={(v) => switchConnectionMode(v)}
              trackColor={{ true: theme.warning, false: theme.border }}
            />
          </View>
          <Text style={[styles.label, { color: theme.text, marginTop: 12 }]}>Backend API URL</Text>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
            value={apiUrl}
            onChangeText={setApiUrl}
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: theme.mint, marginTop: 6 }]}
            onPress={async () => {
              const saved = await setApiBaseUrl(apiUrl);
              Alert.alert('Saved', `API Endpoint set to ${saved}`);
            }}
          >
            <Text style={styles.saveBtnText}>Update API URL</Text>
          </TouchableOpacity>
        </Card>

        <TouchableOpacity
          style={[styles.logoutBtn, { backgroundColor: theme.dangerSoft }]}
          onPress={() =>
            Alert.alert('Sign Out', 'Are you sure you want to log out of SkillMint?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Log Out', style: 'destructive', onPress: logout },
            ])
          }
        >
          <Ionicons name="log-out-outline" size={20} color={theme.danger} />
          <Text style={[styles.logoutText, { color: theme.danger }]}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: 36 },
  avatar: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  name: { fontSize: 19, fontWeight: '800', marginTop: 10 },
  roleTag: { fontSize: 12, fontWeight: '800', marginTop: 4 },
  badgeCard: { width: 155, marginRight: 10, alignItems: 'center', paddingVertical: 14 },
  badgeName: { fontSize: 12.5, fontWeight: '700', marginTop: 6, textAlign: 'center' },
  badgeDesc: { fontSize: 10.5, marginTop: 3, textAlign: 'center' },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 4, marginTop: 6 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 10, height: 42, fontSize: 13.5, marginBottom: 6 },
  saveBtn: { height: 44, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13.5 },
  prefRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prefLabel: { fontSize: 14, fontWeight: '600' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    gap: 8,
    marginTop: 8,
  },
  logoutText: { fontSize: 15, fontWeight: '800' },
});
