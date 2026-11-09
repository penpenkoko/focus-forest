import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useStudy } from '../../state/StudyContext';
import { Card, ProgressBar } from '../../components/ui';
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
  const { tree, forest } = useStudy();
  const stage = getStage(tree.water, tree.type);
  const counts = TREE_TYPES.map((t) => ({ ...t, count: forest.filter((f) => f.type === t.id).length })).filter(
    (t) => t.count > 0
  );
  const latest = forest.at(-1);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>🏞️ わたしの森</Text>
        <Text style={styles.count}>
          <Text style={styles.countNum}>{forest.length}</Text> 本
        </Text>
      </View>

      <ForestScene forest={forest} />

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
              💧 {tree.water} / {WATER_TO_COMPLETE} 回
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
    padding: 16,
    paddingBottom: 32,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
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
