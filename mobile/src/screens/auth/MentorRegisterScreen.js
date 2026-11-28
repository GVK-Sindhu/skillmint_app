import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { Card, Chip } from '../../components/UI';
import { RADIUS, SPACING } from '../../theme/theme';

const EXPERTISE_OPTIONS = ['DSA', 'Web Development', 'React Native', 'Python', 'Java', 'AI/ML', 'Cloud', 'DevOps', 'System Design'];

export default function MentorRegisterScreen({ navigation }) {
  const { theme, registerMentor } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [background, setBackground] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [shortIntro, setShortIntro] = useState('');
  const [expertise, setExpertise] = useState(['DSA', 'Web Development']);
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [loading, setLoading] = useState(false);

  function toggleExpertise(item) {
    setExpertise((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  }

  async function handleSubmit() {
    if (!fullName.trim() || !email.trim() || !password || !background.trim() || !experienceYears.trim() || !shortIntro.trim()) {
      Alert.alert('Missing Fields', 'Please complete all required mentor application fields.');
      return;
    }
    setLoading(true);
    try {
      const res = await registerMentor({
        fullName,
        email,
        password,
        background,
        areasOfExpertise: expertise,
        experienceYears,
        shortIntro,
        githubUrl,
        linkedinUrl,
      });
      Alert.alert('Application Submitted', res.message || 'Admin approval is required before creating public sessions.');
    } catch (err) {
      Alert.alert('Registration Failed', err.message || 'Could not register mentor.');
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
        <Text style={[styles.title, { color: theme.text }]}>Volunteer Mentor Registration</Text>
        <Text style={[styles.subtitle, { color: theme.secondaryText }]}>
          Mentor accounts require Admin approval before creating public student sessions.
        </Text>

        <Card>
          {[
            ['Full Name *', fullName, setFullName, 'e.g., Rahul Verma'],
            ['Email Address *', email, setEmail, 'mentor@company.com', 'email-address'],
            ['Password *', password, setPassword, 'Minimum 6 characters', 'default', true],
            ['Professional / Academic Background *', background, setBackground, 'e.g., Senior SDE at TechCorp'],
            ['Experience *', experienceYears, setExperienceYears, 'e.g., 5 years'],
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

          <Text style={[styles.label, { color: theme.text }]}>Areas of Expertise *</Text>
          <View style={styles.chipWrap}>
            {EXPERTISE_OPTIONS.map((item) => (
              <View key={item} style={{ marginBottom: 8 }}>
                <Chip label={item} active={expertise.includes(item)} color={theme.navy} onPress={() => toggleExpertise(item)} />
              </View>
            ))}
          </View>

          <Text style={[styles.label, { color: theme.text }]}>Short Introduction *</Text>
          <TextInput
            style={[styles.textArea, { borderColor: theme.border, backgroundColor: theme.surfaceAlt, color: theme.text }]}
            value={shortIntro}
            onChangeText={setShortIntro}
            placeholder="Share how you'd like to guide students..."
            placeholderTextColor={theme.secondaryText}
            multiline
          />

          <Text style={[styles.label, { color: theme.text, marginTop: 10 }]}>GitHub / LinkedIn (Optional)</Text>
          <TextInput
            style={[styles.input, { borderColor: theme.border, backgroundColor: theme.surfaceAlt, color: theme.text, marginBottom: 8 }]}
            value={githubUrl}
            onChangeText={setGithubUrl}
            placeholder="https://github.com/username"
            placeholderTextColor={theme.secondaryText}
            autoCapitalize="none"
          />
          <TextInput
            style={[styles.input, { borderColor: theme.border, backgroundColor: theme.surfaceAlt, color: theme.text }]}
            value={linkedinUrl}
            onChangeText={setLinkedinUrl}
            placeholder="https://linkedin.com/in/username"
            placeholderTextColor={theme.secondaryText}
            autoCapitalize="none"
          />

          <TouchableOpacity style={[styles.submitBtn, { backgroundColor: theme.navy }]} onPress={handleSubmit} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>Submit Mentor Application</Text>}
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
  title: { fontSize: 23, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 4, marginBottom: 18, lineHeight: 18 },
  field: { marginBottom: 12 },
  label: { fontSize: 12.5, fontWeight: '700', marginBottom: 5 },
  input: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, height: 44, fontSize: 14 },
  textArea: { borderWidth: 1, borderRadius: RADIUS.md, padding: 12, minHeight: 86, fontSize: 14, textAlignVertical: 'top' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4, marginBottom: 8 },
  submitBtn: { height: 48, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', marginTop: 18 },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
