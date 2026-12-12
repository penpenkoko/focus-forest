import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../lib/alert';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import { Button } from './ui';
import { colors } from '../lib/theme';
import { formatMinutes } from '../lib/stats';
import { deleteMyPost, likePost, myLikedPostIds, myUserId, reportPost, unlikePost } from '../lib/community';
import { t } from '../lib/i18n';

// 「〇分前」のような表示
export function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return t('たった今', 'just now');
  if (diff < 3600) return t(`${Math.floor(diff / 60)}分前`, `${Math.floor(diff / 60)}m ago`);
  if (diff < 86400) return t(`${Math.floor(diff / 3600)}時間前`, `${Math.floor(diff / 3600)}h ago`);
  if (diff < 86400 * 7) return t(`${Math.floor(diff / 86400)}日前`, `${Math.floor(diff / 86400)}d ago`);
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

// 投稿1件。onOpen があるとタップで詳しい画面（コメント）へ
export function PostItem({ post, liked, onToggleLike, onMore, onOpen, showName = true }) {
  const likes = post.likes?.[0]?.count ?? 0;
  const hasStudy = !!post.subject && post.minutes;
  return (
    <Pressable onPress={onOpen} disabled={!onOpen} style={({ pressed }) => [styles.post, pressed && onOpen && { opacity: 0.85 }]}>
      <View style={styles.postHead}>
        {showName && (
          <Pressable onPress={() => router.push(`/community/${post.user_id}`)} hitSlop={6} style={styles.nameWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{post.nickname?.slice(0, 1)}</Text>
            </View>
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

      {hasStudy && (
        <View style={styles.postBody}>
          <View style={[styles.postBar, { backgroundColor: post.subject_color }]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.postSubject}>
              {post.subject}
              <Text style={styles.postMinutes}>　{formatMinutes(post.minutes)}</Text>
            </Text>
            {post.material ? <Text style={styles.postMaterial}>{post.material}</Text> : null}
          </View>
        </View>
      )}
      {post.memo ? <Text style={[styles.postMemo, !hasStudy && { marginTop: 0 }]}>{post.memo}</Text> : null}
      {post.image_url ? <Image source={{ uri: post.image_url }} style={styles.image} resizeMode="cover" /> : null}

      <View style={styles.actions}>
        {onToggleLike && (
          <Pressable onPress={onToggleLike} hitSlop={8} style={styles.action}>
            <Ionicons name={liked ? 'heart' : 'heart-outline'} size={19} color={liked ? '#E5566F' : colors.sub} />
            <Text style={[styles.actionText, liked && { color: '#E5566F' }]}>{likes > 0 ? likes : t('がんばったね', 'Nice work')}</Text>
          </Pressable>
        )}
        {onOpen && (
          <Pressable onPress={onOpen} hitSlop={8} style={styles.action}>
            <Ionicons name="chatbubble-outline" size={18} color={colors.sub} />
            <Text style={styles.actionText}>{post.comment_count > 0 ? post.comment_count : t('コメント', 'Comment')}</Text>
          </Pressable>
        )}
      </View>
    </Pressable>
  );
}

// いいね・通報・非表示・削除をまとめて扱う
export function usePostActions(setPosts) {
  const study = useStudy();
  const [liked, setLiked] = useState([]);
  const [me, setMe] = useState(null);

  useEffect(() => {
    myLikedPostIds().then(setLiked).catch(() => {});
    myUserId().then(setMe);
  }, []);

  const toggleLike = async (post) => {
    const on = liked.includes(post.id);
    // 先に画面を変えて、あとで送る
    setLiked((l) => (on ? l.filter((x) => x !== post.id) : [...l, post.id]));
    setPosts?.((ps) =>
      ps.map((p) =>
        p.id === post.id ? { ...p, likes: [{ count: Math.max(0, (p.likes?.[0]?.count ?? 0) + (on ? -1 : 1)) }] } : p
      )
    );
    try {
      if (on) await unlikePost(post.id);
      else await likePost(post.id);
    } catch {
      // 送れなかったら、画面を元にもどす
      setLiked((l) => (on ? [...l, post.id] : l.filter((x) => x !== post.id)));
      setPosts?.((ps) =>
        ps.map((p) =>
          p.id === post.id ? { ...p, likes: [{ count: Math.max(0, (p.likes?.[0]?.count ?? 0) + (on ? 1 : -1)) }] } : p
        )
      );
    }
  };

  const more = (post, afterDelete) => {
    if (post.user_id === me) {
      Alert.alert(t('自分の投稿', 'Your post'), '', [
        {
          text: t('削除する', 'Delete'),
          style: 'destructive',
          onPress: () =>
            deleteMyPost(post)
              .then(() => {
                setPosts?.((ps) => ps.filter((p) => p.id !== post.id));
                afterDelete?.();
              })
              .catch(() => Alert.alert(t('削除できませんでした', 'Could not delete'))),
        },
        { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      ]);
      return;
    }
    Alert.alert(post.nickname, '', [
      {
        text: t('この投稿を通報', 'Report this post'),
        onPress: () =>
          reportPost(post.id, post.user_id, 'inappropriate')
            .then(() => {
              // 通報した投稿は、すぐに自分の画面から消す（あとで読みこみ直しても出さない）
              study.hidePost(post.id);
              setPosts?.((ps) => ps.filter((p) => p.id !== post.id));
              afterDelete?.();
              Alert.alert(t('通報しました', 'Reported'), t('24時間以内に確認して対応します。ありがとうございます', 'We will review it within 24 hours. Thank you.'));
            })
            .catch(() => Alert.alert(t('送れませんでした', 'Could not send'))),
      },
      {
        text: t('この人を表示しない', 'Hide this person'),
        style: 'destructive',
        onPress: () => {
          study.blockForest(post.user_id);
          setPosts?.((ps) => ps.filter((p) => p.user_id !== post.user_id));
          afterDelete?.();
        },
      },
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
    ]);
  };

  return { liked, toggleLike, more, me };
}

export function ErrorBox({ text, onRetry }) {
  return (
    <View style={styles.errorBox}>
      <Text style={styles.errorText}>{t('読み込めませんでした', 'Could not load')}（{text}）</Text>
      {onRetry && <Button label={t('もう一度', 'Try again')} size="small" variant="outline" onPress={onRetry} />}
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
  postHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  nameWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E3F3EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '800', color: colors.accent },
  postName: { fontSize: 15, fontWeight: '700', color: colors.text, flexShrink: 1 },
  postTime: { fontSize: 12, color: colors.sub },
  postBody: { flexDirection: 'row', gap: 10 },
  postBar: { width: 4, borderRadius: 2 },
  postSubject: { fontSize: 16, fontWeight: '700', color: colors.text },
  postMinutes: { fontSize: 15, fontWeight: '600', color: colors.accent },
  postMaterial: { fontSize: 13, color: colors.sub, marginTop: 2 },
  postMemo: { fontSize: 15, color: colors.text, marginTop: 8, lineHeight: 22 },
  image: { width: '100%', aspectRatio: 4 / 3, borderRadius: 12, marginTop: 10, backgroundColor: colors.track },
  actions: { flexDirection: 'row', gap: 20, marginTop: 12 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { fontSize: 13, color: colors.sub, fontWeight: '600' },
  errorBox: { alignItems: 'center', gap: 12, marginTop: 30 },
  errorText: { fontSize: 14, color: colors.sub, textAlign: 'center' },
});
