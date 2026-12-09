import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../../../state/StudyContext';
import { ErrorBox, PostItem, timeAgo, usePostActions } from '../../../components/CommunityParts';
import { Field, KeyboardAwareScroll } from '../../../components/KeyboardAware';
import { colors } from '../../../lib/theme';
import { addComment, authErrorText, checkPostText, deleteComment, getPost, listenComments } from '../../../lib/community';
import { t } from '../../../lib/i18n';

// 投稿の詳しい画面とコメント
export default function PostScreen() {
  const { id } = useLocalSearchParams();
  const study = useStudy();
  const { settings } = study;
  const [post, setPost] = useState(undefined);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);
  const setPosts = (fn) => setPost((p) => (p ? fn([p])[0] ?? null : p));
  const { liked, toggleLike, more, me } = usePostActions(setPosts);
  const blocked = settings.blockedForests ?? [];

  useEffect(() => {
    getPost(id)
      .then(setPost)
      .catch((e) => setError(e.message));
    return listenComments(id, setComments, (e) => setError(e.message));
  }, [id]);

  const send = async () => {
    if (!settings.nickname) return Alert.alert('コメントするには、先にニックネームを決めてください');
    const t = text.trim();
    if (!t) return;
    const err = checkPostText(t, 200);
    if (err) return Alert.alert(err);
    setSending(true);
    try {
      await addComment(id, t, settings.nickname);
      setText('');
      setPost((p) => p && { ...p, comment_count: (p.comment_count ?? 0) + 1 });
    } catch (e) {
      Alert.alert('送れませんでした', authErrorText(e));
    } finally {
      setSending(false);
    }
  };

  const removeComment = (c) => {
    Alert.alert('このコメントを消しますか？', '', [
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      {
        text: t('消す', 'Delete'),
        style: 'destructive',
        onPress: () => deleteComment(id, c.id).catch(() => Alert.alert('消せませんでした')),
      },
    ]);
  };

  if (error) return <ErrorBox text={error} />;
  if (post === undefined) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.accent} />;
  if (post === null) return <ErrorBox text={t('この投稿は消されました', 'This post was deleted')} />;

  const shown = comments.filter((c) => !blocked.includes(c.user_id));

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <PostItem
        post={post}
        liked={liked.includes(post.id)}
        onToggleLike={() => toggleLike(post)}
        onMore={() => more(post, () => router.back())}
      />

      <Text style={styles.section}>{t('コメント', 'Comments')} {shown.length > 0 ? shown.length : ''}</Text>
      {shown.length === 0 && <Text style={styles.empty}>{t('はじめてのコメントで応援しよう', 'Cheer them on with the first comment')}</Text>}
      {shown.map((c) => (
        <View key={c.id} style={styles.comment}>
          <View style={styles.commentHead}>
            <Pressable onPress={() => router.push(`/community/${c.user_id}`)} hitSlop={6}>
              <Text style={styles.commentName}>{c.nickname}</Text>
            </Pressable>
            <Text style={styles.commentTime}>{timeAgo(c.created_at)}</Text>
            <View style={{ flex: 1 }} />
            {(c.user_id === me || post.user_id === me) && (
              <Pressable onPress={() => removeComment(c)} hitSlop={8}>
                <Ionicons name="trash-outline" size={16} color={colors.faint} />
              </Pressable>
            )}
          </View>
          <Text style={styles.commentText}>{c.text}</Text>
        </View>
      ))}

      <View style={styles.inputRow}>
        <Field
          value={text}
          onChangeText={setText}
          placeholder={t('応援のコメント（200文字まで）', 'A cheering comment (up to 200 characters)')}
          maxLength={200}
          style={{ flex: 1 }}
          returnKeyType="send"
          onSubmitEditing={send}
        />
        <Pressable onPress={send} disabled={sending || !text.trim()} style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.4 }]}>
          <Ionicons name="send" size={18} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAwareScroll>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  section: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 10, marginBottom: 10 },
  empty: { fontSize: 14, color: colors.sub, marginBottom: 10 },
  comment: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  commentHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  commentName: { fontSize: 14, fontWeight: '700', color: colors.text },
  commentTime: { fontSize: 12, color: colors.sub },
  commentText: { fontSize: 15, color: colors.text, lineHeight: 21 },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 12 },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
