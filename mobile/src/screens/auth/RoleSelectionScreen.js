import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Card } from '../../components/UI';
import { RADIUS, SPACING } from '../../theme/theme';

export default function RoleSelectionScreen({ navigation }) {
  const { theme } = useAuth();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </TouchableOpacity>

        <Text style={[styles.title, { color: theme.text }]}>Join SkillMint</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
          Select how you want to participate in the SkillMint ecosystem.
        </Text>

        <TouchableOpacity onPress={() => navigation.navigate('StudentRegister')}>
          <Card style={styles.roleCard}>
            <View style={[styles.iconCircle, { backgroundColor: theme.mintSoft }]}>
              <Ionicons name="school" size={28} color={theme.mint} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[styles.roleTitle, { color: theme.text }]}>I am a Student</Text>
              <Text style={[styles.roleDesc, { color: theme.secondaryText }]}>
                Follow learning tracks, track coding insights, join volunteer mentor sessions, and apply to opportunities.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={theme.secondaryText} />
          </Card>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('MentorRegister')}>
          <Card style={styles.roleCard}>
            <View style={[styles.iconCircle, { backgroundColor: theme.infoSoft }]}>
              <Ionicons name="people" size={28} color={theme.navy} />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[styles.roleTitle, { color: theme.text }]}>I am a Volunteer Mentor</Text>
              <Text style={[styles.roleDesc, { color: theme.secondaryText }]}>
                Host free learning sessions, share resources, and guide students. Requires Admin approval before publishing sessions.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={theme.secondaryText} />
          </Card>
        </TouchableOpacity>

        <Card style={{ backgroundColor: theme.surfaceAlt }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="shield-checkmark" size={18} color={theme.navy} />
            <Text style={[styles.adminNoteTitle, { color: theme.text }]}>Platform Administration</Text>
          </View>
          <Text style={[styles.roleDesc, { color: theme.secondaryText, marginTop: 6 }]}>
            Admin accounts are provisioned securely by platform operators. You can test Admin capabilities using the seeded Demo Admin login.
          </Text>
        </Card>

        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.loginLink}>
          <Text style={{ color: theme.secondaryText }}>
            Already have an account? <Text style={{ color: theme.navy, fontWeight: '700' }}>Sign In</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: SPACING.xl },
  backBtn: { marginBottom: 16, width: 36, height: 36, justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 14, marginTop: 6, marginBottom: 22, lineHeight: 20 },
  roleCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18 },
  iconCircle: { width: 54, height: 54, borderRadius: RADIUS.lg, alignItems: 'center', justifyContent: 'center' },
  roleTitle: { fontSize: 17, fontWeight: '700' },
  roleDesc: { fontSize: 12.5, marginTop: 4, lineHeight: 18 },
  adminNoteTitle: { fontSize: 14, fontWeight: '700' },
  loginLink: { marginTop: 20, alignItems: 'center' },
});
