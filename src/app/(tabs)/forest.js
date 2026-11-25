import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Card, ProgressBar, ScreenHeader } from '../../components/ui';
import TreeView from '../../components/TreeView';
import ForestScene from '../../components/ForestScene';
import { colors, fonts } from '../../lib/theme';
import { WATER_TO_COMPLETE } from '../../lib/config';
import { getStage, getTreeType, TREE_TYPES } from '../../lib/treeStages';

function shortDate(ms) {
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export default function ForestScreen() {
  const { tree, forest, moveForestTree } = useStudy();
  const [editing, setEditing] = useState(false);
  const stage = getStage(tree.water, tree.type);
  const counts = TREE_TYPES.map((t) => ({ ...t, count: forest.filter((f) => f.type === t.id).length })).filter(
    (t) => t.count > 0
  );
  const latest = forest.at(-1);

  return (
    <ScrollView contentContainerStyle={styles.content} scrollEnabled={!editing}>
      <ScreenHeader
        title="わたしの森"
        subtitle="育てきった木がここに植えられます"
        right={
          <Text style={styles.count}>
            <Text style={styles.countNum}>{forest.length}</Text> 本
          </Text>
        }
      />

      <Pressable onPress={() => router.push('/community')} style={({ pressed }) => [styles.community, pressed && { opacity: 0.8 }]}>
        <Ionicons name="people" size={20} color="#fff" />
        <View style={{ flex: 1 }}>
          <Text style={styles.communityTitle}>みんなの森・タイムライン</Text>
          <Text style={styles.communitySub}>ほかの人の森と勉強を見る</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#fff" />
      </Pressable>

      <ForestScene forest={forest} editing={editing} onMove={moveForestTree} />

      {forest.length > 0 && (
        <View style={styles.editRow}>
          <Text style={styles.editHint}>
            {editing ? '木をドラッグして、好きな場所に植えかえよう' : '木をタップすると揺れます'}
          </Text>
          <Pressable
            onPress={() => setEditing((e) => !e)}
            style={({ pressed }) => [styles.editBtn, editing && styles.editBtnOn, pressed && { opacity: 0.7 }]}
          >
            <Text style={[styles.editBtnText, editing && { color: '#fff' }]}>{editing ? '完了' : '並べかえ'}</Text>
          </Pressable>
        </View>
      )}

      {counts.length > 0 && (
        <View style={styles.chips}>
          {counts.map((t) => (
            <View key={t.id} style={styles.chip}>
              <Text style={styles.chipEmoji}>{t.emoji}</Text>
              <Text style={styles.chipText}>
                {t.name} × {t.count}
              </Text>
            </View>
          ))}
        </View>
      )}
      {latest && <Text style={styles.latest}>最後に植えた日：{shortDate(latest.completedAt)}</Text>}

      <Card title="🌱 いま育てている木" style={{ marginTop: 16 }}>
        <View style={styles.current}>
          <TreeView water={tree.water} type={tree.type} scale={0.7} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.currentType}>{getTreeType(tree.type).name}</Text>
            <Text style={styles.currentName}>{stage.name}</Text>
            <Text style={styles.sub}>
              水やり {tree.water} / {WATER_TO_COMPLETE} 回
            </Text>
            <ProgressBar progress={tree.water / WATER_TO_COMPLETE} color={colors.water} />
          </View>
        </View>
        <Text style={styles.hint}>{WATER_TO_COMPLETE}回水やりすると、森に植えられます</Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  count: {
    fontSize: 14,
    color: colors.sub,
    fontWeight: '700',
  },
  countNum: {
    fontFamily: fonts.number,
    fontSize: 28,
    color: colors.break,
  },
  community: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.accent,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
  },
  communityTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  communitySub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    marginTop: 1,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
  },
  editHint: {
    flex: 1,
    fontSize: 13,
    color: colors.sub,
    fontWeight: '600',
  },
  editBtn: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.break,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  editBtnOn: {
    backgroundColor: colors.break,
  },
  editBtnText: {
    color: colors.break,
    fontWeight: '800',
    fontSize: 14,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipEmoji: {
    fontSize: 16,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  latest: {
    fontSize: 12,
    color: colors.sub,
    marginTop: 8,
  },
  current: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  currentType: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sub,
  },
  currentName: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  sub: {
    fontSize: 13,
    color: colors.water,
    fontWeight: '700',
  },
  hint: {
    fontSize: 12,
    color: colors.sub,
    marginTop: 10,
  },
});
