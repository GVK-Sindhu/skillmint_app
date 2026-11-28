import React, { useCallback, useState } from 'react';
import { Alert, Modal, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { AppHeader } from '../../components/AppHeader';
import { Card, Chip, EmptyState, LoadingView } from '../../components/UI';
import { skillmintService } from '../../services/skillmintService';
import { RADIUS, SPACING } from '../../theme/theme';

const POST_TYPES = ['All', 'Discussion', 'Question', 'Announcement', 'Resource', 'Study Group'];

export default function CommunityScreen({ navigation }) {
  const { user, theme } = useAuth();
  const [posts, setPosts] = useState([]);
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [postType, setPostType] = useState('Discussion');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [replyText, setReplyText] = useState({});

  const loadPosts = useCallback(async () => {
    try {
      const list = await skillmintService.getCommunityPosts(typeFilter);
      setPosts(list);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [typeFilter]);

  useFocusEffect(
    useCallback(() => {
      loadPosts();
    }, [loadPosts])
  );

  async function handleCreatePost() {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Missing Fields', 'Please provide both a title and message.');
      return;
    }
    try {
      await skillmintService.createCommunityPost({ type: postType, title, content }, user);
      setTitle('');
      setContent('');
      setModalOpen(false);
      loadPosts();
    } catch (err) {
      Alert.alert('Cannot Post', err.response?.data?.message || err.message);
    }
  }

  async function handleReply(postId) {
    const text = (replyText[postId] || '').trim();
    if (!text) return;
    await skillmintService.replyCommunityPost(postId, text, user);
    setReplyText((p) => ({ ...p, [postId]: '' }));
    loadPosts();
  }

  if (loading) return <LoadingView label="Loading learning community..." />;

  const creatableTypes = user?.role === 'student' ? ['Discussion', 'Question', 'Resource', 'Study Group'] : POST_TYPES.slice(1);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <AppHeader
        title="Learning Community"
        subtitle="Q&A, Mentor Announcements & Study Groups"
        showBack={navigation.canGoBack()}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadPosts(); }} />}
      >
        <TouchableOpacity style={[styles.newPostBtn, { backgroundColor: theme.mint }]} onPress={() => setModalOpen(true)}>
          <Ionicons name="add-circle" size={18} color="#FFFFFF" />
          <Text style={styles.newPostText}>Start a Discussion / Ask Question</Text>
        </TouchableOpacity>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          {POST_TYPES.map((t) => (
            <Chip key={t} label={t} active={typeFilter === t} color={theme.navy} onPress={() => setTypeFilter(t)} />
          ))}
        </ScrollView>

        {posts.length === 0 ? (
          <EmptyState icon="chatbubbles-outline" title="No Posts Yet" subtitle="Be the first to start a discussion." />
        ) : (
          posts.map((p) => (
            <Card key={p._id}>
              <View style={styles.postHead}>
                <View style={[styles.avatar, { backgroundColor: theme.navy }]}>
                  <Text style={styles.avatarText}>{p.authorInitials || 'SM'}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.author, { color: theme.text }]}>
                    {p.authorName} <Text style={{ color: theme.mint, fontSize: 11 }}>({p.authorRole})</Text>
                  </Text>
                  <Text style={[styles.typeBadge, { color: theme.secondaryText }]}>{p.type}</Text>
                </View>
                <TouchableOpacity
                  onPress={async () => {
                    await skillmintService.reportCommunityPost(p._id);
                    Alert.alert('Reported', 'Post flagged for Admin review.');
                  }}
                >
                  <Ionicons name="flag-outline" size={18} color={theme.secondaryText} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.postTitle, { color: theme.text }]}>{p.title}</Text>
              <Text style={[styles.postBody, { color: theme.secondaryText }]}>{p.content}</Text>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.likeBtn}
                  onPress={async () => {
                    await skillmintService.toggleLikePost(p._id);
                    loadPosts();
                  }}
                >
                  <Ionicons name={p.isLiked ? 'heart' : 'heart-outline'} size={18} color={p.isLiked ? theme.danger : theme.secondaryText} />
                  <Text style={{ color: theme.secondaryText, fontSize: 12.5 }}>{p.likesCount || 0} Likes</Text>
                </TouchableOpacity>
                <Text style={{ color: theme.secondaryText, fontSize: 12.5 }}>{(p.replies || []).length} Replies</Text>
              </View>

              {(p.replies || []).map((r, i) => (
                <View key={i} style={[styles.replyBox, { backgroundColor: theme.surfaceAlt }]}>
                  <Text style={[styles.replyAuthor, { color: theme.navy }]}>
                    {r.authorName} ({r.authorRole})
                  </Text>
                  <Text style={[styles.replyText, { color: theme.text }]}>{r.content}</Text>
                </View>
              ))}

              <View style={styles.replyInputRow}>
                <TextInput
                  style={[styles.replyInput, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
                  placeholder="Write a helpful reply..."
                  placeholderTextColor={theme.secondaryText}
                  value={replyText[p._id] || ''}
                  onChangeText={(txt) => setReplyText((prev) => ({ ...prev, [p._id]: txt }))}
                />
                <TouchableOpacity style={[styles.sendBtn, { backgroundColor: theme.navy }]} onPress={() => handleReply(p._id)}>
                  <Ionicons name="send" size={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>New Community Post</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
              {creatableTypes.map((t) => (
                <Chip key={t} label={t} active={postType === t} color={theme.mint} onPress={() => setPostType(t)} />
              ))}
            </ScrollView>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
              placeholder="Title"
              placeholderTextColor={theme.secondaryText}
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={[styles.textArea, { borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceAlt }]}
              placeholder="Share a question, resource, or study group invite..."
              placeholderTextColor={theme.secondaryText}
              value={content}
              onChangeText={setContent}
              multiline
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: theme.surfaceAlt }]} onPress={() => setModalOpen(false)}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtn, { backgroundColor: theme.navy }]} onPress={handleCreatePost}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Publish</Text>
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
  newPostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    gap: 8,
    marginBottom: 12,
  },
  newPostText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13.5 },
  postHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  avatar: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  author: { fontSize: 13.5, fontWeight: '700' },
  typeBadge: { fontSize: 11 },
  postTitle: { fontSize: 15.5, fontWeight: '700', marginBottom: 4 },
  postBody: { fontSize: 13, lineHeight: 19 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, marginBottom: 8 },
  likeBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  replyBox: { padding: 9, borderRadius: RADIUS.sm, marginTop: 6 },
  replyAuthor: { fontSize: 11.5, fontWeight: '700' },
  replyText: { fontSize: 12.5, marginTop: 2 },
  replyInputRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  replyInput: { flex: 1, borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 10, height: 38, fontSize: 12.5 },
  sendBtn: { width: 38, height: 38, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 20 },
  modalCard: { borderRadius: RADIUS.lg, padding: 18 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 10, height: 42, fontSize: 13.5, marginBottom: 10 },
  textArea: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 10, minHeight: 85, fontSize: 13.5, textAlignVertical: 'top' },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 14 },
  modalBtn: { flex: 1, paddingVertical: 11, borderRadius: RADIUS.md, alignItems: 'center' },
});
