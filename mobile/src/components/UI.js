import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { RADIUS, SPACING } from '../theme/theme';

export function Card({ children, style }) {
  const { theme } = useAuth();
  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }, style]}>
      {children}
    </View>
  );
}

export function StatCard({ icon, label, value, color, sublabel }) {
  const { theme } = useAuth();
  const tint = color || theme.navy;
  return (
    <Card style={styles.statCard}>
      <View style={[styles.statIconWrap, { backgroundColor: `${tint}18` }]}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.secondaryText }]}>{label}</Text>
      {sublabel ? <Text style={[styles.statSub, { color: tint }]}>{sublabel}</Text> : null}
    </Card>
  );
}

export function ProgressBar({ percentage = 0, color, height = 8 }) {
  const { theme } = useAuth();
  const clamped = Math.max(0, Math.min(100, percentage));
  return (
    <View style={[styles.track, { height, backgroundColor: theme.surfaceAlt }]}>
      <View style={[styles.fill, { width: `${clamped}%`, backgroundColor: color || theme.mint }]} />
    </View>
  );
}

export function Chip({ label, active, onPress, color }) {
  const { theme } = useAuth();
  const bg = active ? color || theme.navy : theme.surfaceAlt;
  const fg = active ? '#FFFFFF' : theme.secondaryText;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      style={[styles.chip, { backgroundColor: bg }]}
    >
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function SectionHeader({ title, actionLabel, onAction }) {
  const { theme } = useAuth();
  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction}>
          <Text style={[styles.sectionAction, { color: theme.mint }]}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function LoadingView({ label = 'Loading SkillMint...' }) {
  const { theme } = useAuth();
  return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={theme.navy} />
      <Text style={[styles.emptySubtitle, { color: theme.secondaryText, marginTop: 10 }]}>{label}</Text>
    </View>
  );
}

export function EmptyState({ icon = 'folder-open-outline', title, subtitle, actionLabel, onAction }) {
  const { theme } = useAuth();
  return (
    <Card style={styles.emptyCard}>
      <Ionicons name={icon} size={36} color={theme.secondaryText} />
      <Text style={[styles.emptyTitle, { color: theme.text }]}>{title}</Text>
      {subtitle ? <Text style={[styles.emptySubtitle, { color: theme.secondaryText }]}>{subtitle}</Text> : null}
      {actionLabel && onAction ? (
        <TouchableOpacity onPress={onAction} style={[styles.retryBtn, { backgroundColor: theme.navy }]}>
          <Text style={styles.retryText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </Card>
  );
}

export function BarChart({ data = [], valueKey = 'value', labelKey = 'label', barColor }) {
  const { theme } = useAuth();
  const maxVal = Math.max(1, ...data.map((d) => Number(d[valueKey] || 0)));
  return (
    <View style={styles.chartRow}>
      {data.map((item, idx) => {
        const val = Number(item[valueKey] || 0);
        const barH = Math.max(6, Math.round((val / maxVal) * 86));
        return (
          <View key={idx} style={styles.chartCol}>
            <Text style={[styles.chartVal, { color: theme.secondaryText }]}>{val}</Text>
            <View style={[styles.chartTrack, { backgroundColor: theme.surfaceAlt }]}>
              <View
                style={[
                  styles.chartBar,
                  { height: barH, backgroundColor: barColor || theme.mint },
                ]}
              />
            </View>
            <Text style={[styles.chartLabel, { color: theme.secondaryText }]}>{item[labelKey]}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  statCard: {
    width: '48%',
    marginBottom: SPACING.md,
    padding: SPACING.md,
  },
  statIconWrap: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 12, marginTop: 2 },
  statSub: { fontSize: 11, fontWeight: '600', marginTop: 3 },
  track: { width: '100%', borderRadius: RADIUS.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: RADIUS.pill },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    marginRight: 8,
  },
  chipText: { fontSize: 12, fontWeight: '600' },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  sectionAction: { fontSize: 13, fontWeight: '700' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyCard: { alignItems: 'center', paddingVertical: 28 },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 10, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, marginTop: 4, textAlign: 'center', lineHeight: 19 },
  retryBtn: { marginTop: 14, paddingHorizontal: 18, paddingVertical: 10, borderRadius: RADIUS.md },
  retryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  chartRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: 8 },
  chartCol: { alignItems: 'center', flex: 1 },
  chartVal: { fontSize: 10, fontWeight: '600', marginBottom: 4 },
  chartTrack: { width: 18, height: 88, borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden' },
  chartBar: { width: '100%', borderRadius: 6 },
  chartLabel: { fontSize: 11, marginTop: 5, fontWeight: '600' },
});
