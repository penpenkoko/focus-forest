import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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

// ほかの人の森（見るだけ。木をタップすると揺れる）
export default function OtherForestScreen() {
  const { id } = useLocalSearchParams();
  const study = useStudy();
  const [forest, setForest] = useState(null);
  const [posts, setPosts] = useState([]);
  const [error, setError] = useState(null);
  const [me, setMe] = useState(null);
  const { liked, toggleLike } = usePostActions(setPosts);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [f, p] = await Promise.all([getForest(id), listTimeline({ userId: id, limit: 20 })]);
      setForest(f ?? false);
      setPosts(p ?? []);
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => {
    load();
    myUserId().then(setMe);
  }, [load]);

  const more = () => {
    Alert.alert(forest?.nickname ?? '', '', [
      {
        text: 'この森を通報',
        onPress: () =>
          reportForest(id, 'inappropriate')
            .then(() => Alert.alert('通報しました', '確認して対応します。ありがとうございます'))
            .catch(() => Alert.alert('送れませんでした')),
      },
      {
        text: 'この人を表示しない',
        style: 'destructive',
        onPress: () => {
          study.blockForest(id);
          router.back();
        },
      },
      { text: 'キャンセル', style: 'cancel' },
    ]);
  };

  if (error) return <ErrorBox text={error} onRetry={load} />;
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
          title: forest ? `${forest.nickname}の森` : '森',
          headerRight: () =>
            forest && !isMe ? (
              <Pressable onPress={more} hitSlop={10}>
                <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
              </Pressable>
            ) : null,
        }}
      />

      {!forest ? (
        <Text style={styles.empty}>この森は公開されていません</Text>
      ) : (
        <>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{forest.tree_count}</Text>
              <Text style={styles.statLabel}>本の木</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNum}>{formatHoursShort(forest.total_minutes)}</Text>
              <Text style={styles.statLabel}>合計の勉強</Text>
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
            <Card title="いま育てている木" style={{ marginTop: 14 }}>
              <View style={styles.current}>
                <TreeView water={current.water} type={current.type} scale={0.6} />
                <View>
                  <Text style={styles.currentName}>{getStage(current.water, current.type).name}</Text>
                  <Text style={styles.currentSub}>水やり {current.water} / 20 回</Text>
                </View>
              </View>
            </Card>
          )}

          <Text style={styles.section}>最近の勉強</Text>
          {posts.length === 0 && <Text style={styles.emptySmall}>公開されている勉強の記録はありません</Text>}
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
