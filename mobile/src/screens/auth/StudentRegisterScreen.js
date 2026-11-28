import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Card, Chip } from '../../components/UI';
import { RADIUS, SPACING } from '../../theme/theme';

const INTEREST_OPTIONS = ['React Native', 'Full Stack Web', 'DSA', 'Python', 'Java', 'AI/ML', 'Cloud', 'DevOps', 'Android'];

export default function StudentRegisterScreen({ navigation }) {
  const { theme, registerStudent } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [branch, setBranch] = useState('');
  const [graduationYear, setGraduationYear] = useState('2027');
  const [currentYear, setCurrentYear] = useState('3rd Year');
  const [selectedInterests, setSelectedInterests] = useState(['React Native', 'DSA']);
  const [github, setGithub] = useState('');
  const [leetcode, setLeetcode] = useState('');
  const [codolio, setCodolio] = useState('');
  const [loading, setLoading] = useState(false);

  function toggleInterest(item) {
    setSelectedInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  async function handleSubmit() {
    if (!fullName.trim() || !email.trim() || !password || !collegeName.trim() || !branch.trim() || !graduationYear.trim() || !currentYear.trim()) {
      Alert.alert('Missing Fields', 'Please complete all required student fields.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await registerStudent({
        fullName,
        email,
        password,
        collegeName,
        branch,
        graduationYear: Number(graduationYear),
        currentYear,
        technicalInterests: selectedInterests,
        codingLinks: { github, leetcode, codolio },
      });
    } catch (err) {
      Alert.alert('Registration Failed', err.message || 'Could not create student account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Student Registration</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
          Personalize your learning paths, opportunities, and coding insights.
        </Text>

        <Card>
          {[
            ['Full Name *', fullName, setFullName, 'e.g., Sindhu Sharma'],
            ['Email Address *', email, setEmail, 'student@college.edu', 'email-address'],
            ['Password * (min 6 chars)', password, setPassword, 'Create a strong password', 'default', true],
            ['College Name *', collegeName, setCollegeName, 'e.g., NIT Warangal'],
            ['Branch / Major *', branch, setBranch, 'e.g., Computer Science'],
            ['Graduation Year *', graduationYear, setGraduationYear, '2027', 'numeric'],
            ['Current Year *', currentYear, setCurrentYear, 'e.g., 3rd Year'],
          ].map(([label, val, setter, placeholder, kb, secure]) => (
            <View key={label} style={styles.field}>
              <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, backgroundColor: theme.surfaceAlt, color: theme.text }]}
                value={val}
                onChangeText={setter}
                placeholder={placeholder}
                placeholderTextColor={theme.secondaryText}
                keyboardType={kb || 'default'}
                autoCapitalize={kb === 'email-address' ? 'none' : 'sentences'}
                secureTextEntry={!!secure}
              />
            </View>
          ))}

          <Text style={[styles.label, { color: theme.text, marginTop: 6 }]}>Technical Interests</Text>
          <View style={styles.chipWrap}>
            {INTEREST_OPTIONS.map((item) => (
              <View key={item} style={{ marginBottom: 8 }}>
                <Chip
                  label={item}
                  active={selectedInterests.includes(item)}
                  color={theme.mint}
                  onPress={() => toggleInterest(item)}
                />
              </View>
            ))}
          </View>

          <Text style={[styles.sectionNote, { color: theme.navy }]}>Coding Profile Links (Optional)</Text>
          <TextInput
            style={[styles.input, { borderColor: theme.border, backgroundColor: theme.surfaceAlt, color: theme.text, marginBottom: 8 }]}
            value={github}
            onChangeText={setGithub}
            placeholder="GitHub username"
            placeholderTextColor={theme.secondaryText}
            autoCapitalize="none"
          />
          <TextInput
            style={[styles.input, { borderColor: theme.border, backgroundColor: theme.surfaceAlt, color: theme.text, marginBottom: 8 }]}
            value={leetcode}
            onChangeText={setLeetcode}
            placeholder="LeetCode username"
            placeholderTextColor={theme.secondaryText}
            autoCapitalize="none"
          />
          <TextInput
            style={[styles.input, { borderColor: theme.border, backgroundColor: theme.surfaceAlt, color: theme.text }]}
            value={codolio}
            onChangeText={setCodolio}
            placeholder="Codolio profile URL"
            placeholderTextColor={theme.secondaryText}
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: theme.mint }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>Create Student Account</Text>}
          </TouchableOpacity>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: SPACING.xl, paddingBottom: 40 },
  backBtn: { marginBottom: 10, width: 36, height: 36, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 4, marginBottom: 18 },
  field: { marginBottom: 12 },
  label: { fontSize: 12.5, fontWeight: '700', marginBottom: 5 },
  input: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, height: 44, fontSize: 14 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6, marginBottom: 8 },
  sectionNote: { fontSize: 13, fontWeight: '800', marginTop: 8, marginBottom: 8 },
  submitBtn: { height: 48, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
