import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { RADIUS, SPACING } from '../theme/theme';

export function AppHeader({ title, subtitle, unreadCount = 0, onNotificationsPress, onProfilePress, showBack, onBack }) {
  const { user, theme, isOfflineDemo } = useAuth();

  return (
    <View style={[styles.container, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
      <View style={styles.leftRow}>
        {showBack ? (
          <TouchableOpacity onPress={onBack} style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt }]}>
            <Ionicons name="arrow-back" size={20} color={theme.text} />
          </TouchableOpacity>
        ) : (
          <View style={[styles.brandBadge, { backgroundColor: theme.navy }]}>
            <Ionicons name="sparkles" size={16} color={theme.gold} />
          </View>
        )}
        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: theme.secondaryText }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.rightRow}>
        {isOfflineDemo ? (
          <View style={[styles.demoPill, { backgroundColor: theme.warningSoft }]}>
            <Text style={[styles.demoText, { color: theme.warning }]}>DEMO</Text>
          </View>
        ) : null}
        {onNotificationsPress ? (
          <TouchableOpacity
            onPress={onNotificationsPress}
            style={[styles.iconBtn, { backgroundColor: theme.surfaceAlt }]}
            accessibilityLabel="Notifications"
          >
            <Ionicons name="notifications-outline" size={20} color={theme.text} />
            {unreadCount > 0 ? (
              <View style={[styles.dot, { backgroundColor: theme.mint }]}>
                <Text style={styles.dotText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : null}
        {onProfilePress ? (
          <TouchableOpacity
            onPress={onProfilePress}
            style={[styles.avatarBtn, { backgroundColor: theme.navy }]}
            accessibilityLabel="Open profile and settings"
          >
            <Text style={styles.avatarText}>{user?.avatarInitials || 'SM'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  leftRow: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
  brandBadge: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  titleBlock: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700' },
  subtitle: { fontSize: 12, marginTop: 1 },
  rightRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  dotText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  demoPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  demoText: { fontSize: 10, fontWeight: '800' },
});
