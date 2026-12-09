import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useStudy } from '../state/StudyContext';
import GrowingTreeArt from '../components/GrowingTreeArt';
import { colors } from '../lib/theme';
import { getTreeType, TREE_TYPES } from '../lib/treeStages';
import { dexSummary, isUnlocked, UNLOCK_AT } from '../lib/collection';
import { t } from '../lib/i18n';

// 次に育てる花や木をえらぶ画面。どの色が咲くかは、咲くまでのお楽しみ
export default function SeedsScreen() {
  const { tree, forest, premium, setTreeType } = useStudy();
  const dex = dexSummary(forest);
  const planted = forest.length;
  const unlocked = TREE_TYPES.filter((t) => isUnlocked(t.id, planted, premium));

  const choose = (id) => {
    Haptics.selectionAsync().catch(() => {});
    setTreeType(id);
    router.back();
  };

  const random = () => {
    const others = unlocked.filter((t) => t.id !== tree.type);
    const list = others.length ? others : unlocked;
    choose(list[Math.floor(Math.random() * list.length)].id);
  };

  const sections = [
    { kind: 'flower', title: t('花', 'Flowers') },
    { kind: 'tree', title: t('木', 'Trees') },
  ];

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.lead}>{t('次はどれを育てる？', 'What will you grow next?')}</Text>
      <Text style={styles.leadSub}>{t('何色が咲くかは、咲いてからのお楽しみ。たまに金色のレアも…！', 'The color is a surprise until it blooms. Sometimes a rare gold one appears…!')}</Text>
      {tree.water > 0 && (
        <Text style={styles.note}>
          {t(
            `いま育てている${getTreeType(tree.type).name}は水やり${tree.water}回目。種類を変えても成長はそのままです`,
            `Your ${getTreeType(tree.type).name} has been watered ${tree.water} times. Changing the kind keeps its growth.`
          )}
        </Text>
      )}

      <Pressable onPress={random} style={({ pressed }) => [styles.random, pressed && { opacity: 0.85 }]}>
        <Ionicons name="shuffle" size={20} color="#fff" />
        <Text style={styles.randomText}>{t('おまかせで えらぶ', 'Surprise me')}</Text>
      </Pressable>

      {sections.map((sec) => (
        <View key={sec.kind}>
          <Text style={styles.section}>{sec.title}</Text>
          <View style={styles.grid}>
            {dex.species
              .filter((s) => s.kind === sec.kind)
              .map((s) => {
                const open = isUnlocked(s.id, planted, premium);
                const selected = tree.type === s.id;
                const shown = s.colors.find((c) => c.count > 0)?.id;
                return (
                  <Pressable
                    key={s.id}
                    disabled={!open}
                    onPress={() => choose(s.id)}
                    style={({ pressed }) => [styles.card, selected && styles.cardOn, !open && styles.cardLocked, pressed && { opacity: 0.8 }]}
                  >
                    <View style={!open && { opacity: 0.25 }}>
                      <GrowingTreeArt water={10} type={s.id} color={shown} width={84} height={84} />
                    </View>
                    <Text style={styles.name}>{open ? s.name : '???'}</Text>
                    {open ? (
                      <Text style={styles.meta}>
                        {s.found}/{s.colors.length} {t('色', 'colors')} · {s.count}{t('本', '')}
                      </Text>
                    ) : (
                      <View style={styles.lockRow}>
                        <Ionicons name="lock-closed" size={11} color={colors.sub} />
                        <Text style={styles.meta}>{t(`あと${UNLOCK_AT[s.id] - planted}本で解放`, `Plant ${UNLOCK_AT[s.id] - planted} more to unlock`)}</Text>
                      </View>
                    )}
                    {selected && (
                      <View style={styles.selectedTag}>
                        <Text style={styles.selectedText}>{t('育て中', 'Growing')}</Text>
                      </View>
                    )}
                    {open && s.count === 0 && (
                      <View style={styles.newTag}>
                        <Text style={styles.newText}>NEW</Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
          </View>
        </View>
      ))}

      {!premium && (
        <Pressable onPress={() => router.push('/premium')} style={styles.premium}>
          <Text style={styles.premiumText}>{t('プレミアムなら、すべての種がすぐに育てられます ›', 'With Premium, you can grow every seed right away ›')}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  lead: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.text,
  },
  leadSub: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.sub,
    marginTop: 4,
  },
  note: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.water,
    marginTop: 8,
  },
  random: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 16,
    paddingVertical: 13,
    marginTop: 14,
  },
  randomText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  section: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginTop: 18,
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    width: '31%',
    flexGrow: 1,
    maxWidth: '33%',
    backgroundColor: colors.card,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 10,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardOn: {
    borderColor: colors.accent,
  },
  cardLocked: {
    backgroundColor: colors.track,
  },
  name: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    marginTop: 4,
  },
  meta: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.sub,
    marginTop: 1,
  },
  lockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  selectedTag: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  selectedText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  newTag: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: '#FF6B6B',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  newText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '900',
  },
  premium: {
    marginTop: 20,
    alignItems: 'center',
  },
  premiumText: {
    color: colors.premium,
    fontWeight: '800',
    fontSize: 13,
  },
});
