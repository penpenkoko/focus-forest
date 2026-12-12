import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import ForestScene from '../../components/ForestScene';
import TreeView from '../../components/TreeView';
import { Card } from '../../components/ui';
import { ErrorBox, PostItem, usePostActions } from '../../components/CommunityParts';
import { colors, fonts } from '../../lib/theme';
import { formatHoursShort } from '../../lib/stats';
import { getStage, getTreeType } from '../../lib/treeStages';
import { getForest, listTimeline, myUserId, reportForest } from '../../lib/community';
import { t } from '../../lib/i18n';
import { WATER_TO_COMPLETE } from '../../lib/config';

// ほかの人の森（見るだけ。木をタップすると揺れる）
export default function OtherForestScreen() {
  const { id } = useLocalSearchParams();
  const study = useStudy();
  const [forest, setForest] = useState(null);
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState(null);
  const [me, setMe] = useState(null);
  const { liked, toggleLike } = usePostActions(setPosts);

  const [attempt, setAttempt] = useState(0); // 「もう一度」を押した回数

  useEffect(() => {
    let alive = true;
    Promise.all([getForest(id), listTimeline({ userId: id, limit: 20 })]).then(
      ([f, p]) => {
        if (!alive) return;
        setForest(f ?? false);
        setPosts(p ?? []);
        setError(null);
      },
      (e) => alive && setError(e.message)
    );
    myUserId().then((uid) => alive && setMe(uid));
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  const more = () => {
    Alert.alert(forest?.nickname ?? '', '', [
      {
        text: t('この森を通報', 'Report this forest'),
        onPress: () =>
          reportForest(id, 'inappropriate')
            .then(() => Alert.alert(t('通報しました', 'Reported'), t('確認して対応します。ありがとうございます', 'We will review it. Thank you.')))
            .catch(() => Alert.alert(t('送れませんでした', 'Could not send'))),
      },
      {
        text: t('この人を表示しない', 'Hide this person'),
        style: 'destructive',
        onPress: () => {
          study.blockForest(id);
          router.back();
        },
      },
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
    ]);
  };

  if (error) {
    return (
      <ErrorBox
        text={error}
        onRetry={() => {
          setError(null);
          setAttempt((a) => a + 1);
        }}
      />
    );
  }
  if (forest === null) return <ActivityIndicator style={{ marginTop: 60 }} color={colors.accent} />;

  const isMe = id === me;
  const trees = forest ? forest.trees ?? [] : [];
  const counts = {};
  for (const t of trees) counts[t.type] = (counts[t.type] ?? 0) + 1;
  const current = forest?.current;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Stack.Screen
        options={{
          title: forest ? t(`${forest.nickname}の森`, `${forest.nickname}'s forest`) : t('森', 'Forest'),
          headerRight: () =>
            forest && !isMe ? (
              <Pressable onPress={more} hitSlop={10}>
                <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
              </Pressable>
            ) : null,
        }}
      />

      {!forest ? (
        <Text style={styles.empty}>{t('この森は公開されていません', 'This forest is not shared')}</Text>
      ) : (
        <>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{forest.tree_count}</Text>
              <Text style={styles.statLabel}>{t('本', 'plants')}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{formatHoursShort(forest.total_minutes)}</Text>
              <Text style={styles.statLabel}>{t('合計の勉強', 'Total study')}</Text>
            </View>
          </View>

          <ForestScene forest={trees} />

          {Object.keys(counts).length > 0 && (
            <View style={styles.chips}>
              {Object.entries(counts).map(([type, n]) => (
                <Text key={type} style={styles.chip}>
                  {getTreeType(type).emoji} {getTreeType(type).name} × {n}
                </Text>
              ))}
            </View>
          )}

          {current && (
            <Card title={t('いま育てている花', 'Growing now')} style={{ marginTop: 14 }}>
              <View style={styles.current}>
                <TreeView water={current.water} type={current.type} color={current.color} scale={0.6} />
                <View>
                  <Text style={styles.currentName}>{getStage(current.water, current.type).name}</Text>
                  <Text style={styles.currentSub}>{t('水やり', 'Water')} {current.water} / {WATER_TO_COMPLETE}</Text>
                </View>
              </View>
            </Card>
          )}

          <Text style={styles.section}>{t('最近の勉強', 'Recent study')}</Text>
          {posts.length === 0 && <Text style={styles.emptySmall}>{t('公開されている勉強の記録はありません', 'No shared study records')}</Text>}
          {posts.map((p) => (
            <PostItem
              key={p.id}
              post={p}
              showName={false}
              liked={liked.includes(p.id)}
              onToggleLike={() => toggleLike(p)}
              onOpen={() => router.push(`/community/post/${p.id}`)}
            />
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  empty: { fontSize: 15, color: colors.sub, textAlign: 'center', marginTop: 60 },
  emptySmall: { fontSize: 14, color: colors.sub },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: 14, padding: 12, alignItems: 'center' },
  statNum: { fontFamily: fonts.number, fontSize: 24, color: colors.text },
  statLabel: { fontSize: 12, color: colors.sub, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  chip: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    overflow: 'hidden',
  },
  current: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  currentName: { fontSize: 18, fontWeight: '800', color: colors.text },
  currentSub: { fontSize: 13, color: colors.sub, marginTop: 2 },
  section: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 18, marginBottom: 10 },
});
