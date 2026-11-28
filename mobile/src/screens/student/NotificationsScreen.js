import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { Card, EmptyState, LoadingView } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { SPACING } from '../../theme/theme';

export default function NotificationsScreen({ navigation }) {
  const { theme } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const list = await skillmintService.getNotifications();
      setItems(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) return <LoadingView label="Loading notifications..." />;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader title="Notifications" subtitle="Sessions, hackathons & reminders" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.scroll}>
        {items.length > 0 ? (
          <TouchableOpacity
            onPress={async () => {
              await skillmintService.markAllNotificationsRead();
              load();
            }}
            style={styles.markAll}
          >
            <Text style={{ color: theme.mint, fontWeight: '700', fontSize: 13 }}>Mark All as Read</Text>
          </TouchableOpacity>
        ) : null}

        {items.length === 0 ? (
          <EmptyState icon="notifications-off-outline" title="All Caught Up" subtitle="No new notifications right now." />
        ) : (
          items.map((n) => (
            <Card key={n._id} style={!n.isRead ? { borderColor: theme.mint, borderWidth: 1.2 } : undefined}>
              <View style={styles.row}>
                <Ionicons
                  name={n.category === 'session' ? 'videocam' : n.category === 'hackathon' ? 'trophy' : 'notifications'}
                  size={20}
                  color={n.isRead ? theme.secondaryText : theme.mint}
                />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.title, { color: theme.text }]}>{n.title}</Text>
                  <Text style={[styles.msg, { color: theme.secondaryText }]}>{n.message}</Text>
                </View>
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
  scroll: { padding: SPACING.lg },
  markAll: { alignSelf: 'flex-end', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  title: { fontSize: 14.5, fontWeight: '700' },
  msg: { fontSize: 12.5, marginTop: 3, lineHeight: 18 },
});
