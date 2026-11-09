import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useStudy } from '../../state/StudyContext';
import { Card, ProgressBar } from '../../components/ui';
import TreeView from '../../components/TreeView';
import { colors } from '../../lib/theme';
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

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card title="🌱 いま育てている木">
        <View style={styles.current}>
          <TreeView water={tree.water} type={tree.type} scale={0.8} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={styles.currentType}>{getTreeType(tree.type).name}</Text>
            <Text style={styles.currentName}>{stage.name}</Text>
            <Text style={styles.sub}>
              💧 {tree.water} / {WATER_TO_COMPLETE} 回
            </Text>
            <ProgressBar progress={tree.water / WATER_TO_COMPLETE} color={colors.water} />
          </View>
        </View>
      </Card>

      <Card title={`🏞️ わたしの森  ${forest.length}本`}>
        {forest.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>まだ木がありません</Text>
            <Text style={styles.empty}>20回水やりをすると</Text>
            <Text style={styles.empty}>森に植えられます 🌳</Text>
          </View>
        ) : (
          <>
            <View style={styles.meadow}>
              {forest.map((f) => (
                <View key={f.id} style={styles.treeItem}>
                  <Text style={styles.treeEmoji}>{getTreeType(f.type).emoji}</Text>
                  <Text style={styles.treeDate}>{shortDate(f.completedAt)}</Text>
                </View>
              ))}
            </View>
            <View style={styles.counts}>
              {counts.map((t) => (
                <Text key={t.id} style={styles.count}>
                  {t.emoji} {t.name} × {t.count}
                </Text>
              ))}
            </View>
          </>
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  current: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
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
    fontSize: 14,
    color: colors.water,
    fontWeight: '600',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 2,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  empty: {
    fontSize: 14,
    color: colors.sub,
  },
  meadow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#E6F2DC',
    borderRadius: 14,
    padding: 8,
  },
  treeItem: {
    width: '20%',
    alignItems: 'center',
    paddingVertical: 6,
  },
  treeEmoji: {
    fontSize: 34,
  },
  treeDate: {
    fontSize: 10,
    color: '#5E7A4E',
  },
  counts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
  },
  count: {
    fontSize: 14,
    color: colors.text,
  },
});
