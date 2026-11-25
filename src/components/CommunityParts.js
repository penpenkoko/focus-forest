import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Button } from './ui';
import { colors } from '../lib/theme';
import { formatMinutes } from '../lib/stats';
import { likePost, myLikedPostIds, reportPost, unlikePost } from '../lib/community';

// 「〇分前」のような表示
export function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'たった今';
  if (diff < 3600) return `${Math.floor(diff / 60)}分前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}時間前`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}日前`;
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function PostItem({ post, liked, onToggleLike, onMore, showName = true }) {
  const likes = post.likes?.[0]?.count ?? 0;
  return (
    <View style={styles.post}>
      <View style={styles.postHead}>
        {showName && (
          <Pressable onPress={() => router.push(`/community/${post.user_id}`)} hitSlop={6} style={{ flexShrink: 1 }}>
            <Text style={styles.postName} numberOfLines={1}>
              {post.nickname}
            </Text>
          </Pressable>
        )}
        <Text style={styles.postTime}>{timeAgo(post.studied_at)}</Text>
        <View style={{ flex: 1 }} />
        {onMore && (
          <Pressable onPress={onMore} hitSlop={10}>
            <Ionicons name="ellipsis-horizontal" size={18} color={colors.faint} />
          </Pressable>
        )}
      </View>
      <View style={styles.postBody}>
        <View style={[styles.postBar, { backgroundColor: post.subject_color }]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.postSubject}>
            {post.subject}
            <Text style={styles.postMinutes}>　{formatMinutes(post.minutes)}</Text>
          </Text>
          {post.material ? <Text style={styles.postMaterial}>{post.material}</Text> : null}
          {post.memo ? <Text style={styles.postMemo}>{post.memo}</Text> : null}
        </View>
      </View>
      {onToggleLike && (
        <Pressable onPress={onToggleLike} hitSlop={8} style={styles.like}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={18} color={liked ? '#E5566F' : colors.sub} />
          <Text style={[styles.likeText, liked && { color: '#E5566F' }]}>{likes > 0 ? likes : 'がんばったね'}</Text>
        </Pressable>
      )}
    </View>
  );
}

// いいね・通報・非表示をまとめて扱う
export function usePostActions(setPosts) {
  const study = useStudy();
  const [liked, setLiked] = useState([]);

  useEffect(() => {
    myLikedPostIds().then(setLiked).catch(() => {});
  }, []);

  const toggleLike = async (post) => {
    const on = liked.includes(post.id);
    // 先に画面を変えて、あとで送る
    setLiked((l) => (on ? l.filter((x) => x !== post.id) : [...l, post.id]));
    setPosts((ps) =>
      ps.map((p) =>
        p.id === post.id ? { ...p, likes: [{ count: Math.max(0, (p.likes?.[0]?.count ?? 0) + (on ? -1 : 1)) }] } : p
      )
    );
    try {
      if (on) await unlikePost(post.id);
      else await likePost(post.id);
    } catch {
      // 失敗しても大きな問題はないので何もしない
    }
  };

  const more = (post) => {
    Alert.alert(post.nickname, '', [
      {
        text: 'この投稿を通報',
        onPress: () =>
          reportPost(post.id, post.user_id, 'inappropriate')
            .then(() => Alert.alert('通報しました', '確認して対応します。ありがとうございます'))
            .catch(() => Alert.alert('送れませんでした')),
      },
      {
        text: 'この人を表示しない',
        style: 'destructive',
        onPress: () => {
          study.blockForest(post.user_id);
          setPosts((ps) => ps.filter((p) => p.user_id !== post.user_id));
        },
      },
      { text: 'キャンセル', style: 'cancel' },
    ]);
  };

  return { liked, toggleLike, more };
}

export function ErrorBox({ text, onRetry }) {
  return (
    <View style={styles.errorBox}>
      <Text style={styles.errorText}>読み込めませんでした（{text}）</Text>
      <Button label="もう一度" size="small" variant="outline" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  post: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  postHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  postName: { fontSize: 15, fontWeight: '700', color: colors.text },
  postTime: { fontSize: 12, color: colors.sub },
  postBody: { flexDirection: 'row', gap: 10 },
  postBar: { width: 4, borderRadius: 2 },
  postSubject: { fontSize: 16, fontWeight: '700', color: colors.text },
  postMinutes: { fontSize: 15, fontWeight: '600', color: colors.accent },
  postMaterial: { fontSize: 13, color: colors.sub, marginTop: 2 },
  postMemo: { fontSize: 14, color: colors.text, marginTop: 6, lineHeight: 20 },
  like: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, alignSelf: 'flex-start' },
  likeText: { fontSize: 13, color: colors.sub, fontWeight: '600' },
  errorBox: { alignItems: 'center', gap: 12, marginTop: 30 },
  errorText: { fontSize: 14, color: colors.sub, textAlign: 'center' },
});
