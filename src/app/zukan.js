import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../state/StudyContext';
import GrowingTreeArt from '../components/GrowingTreeArt';
import { ProgressBar } from '../components/ui';
import { colors } from '../lib/theme';
import { DEX_TITLES, dexSummary, dexTitle, isUnlocked, UNLOCK_AT } from '../lib/collection';
import { t } from '../lib/i18n';

function shortDate(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

// 色の丸（見つけた色は塗る、まだの色は「？」）
function Swatch({ c, size = 16 }) {
  const found = c.count > 0;
  return (
    <View
      style={[
        styles.swatch,
        { width: size, height: size, borderRadius: size / 2 },
        found ? { backgroundColor: c.hex } : styles.swatchEmpty,
        c.rare && styles.swatchRare,
      ]}
    >
      {!found && <Text style={[styles.swatchQ, { fontSize: size * 0.6 }]}>?</Text>}
    </View>
  );
}

function Detail({ s, onClose }) {
  const firstFound = s.colors.find((c) => c.count > 0);
  const [colorId, setColorId] = useState(firstFound?.id);
  const current = s.colors.find((c) => c.id === colorId);
  const missing = s.colors.length - s.found;
  return (
    <View style={styles.sheet}>
      <View style={styles.sheetHead}>
        <Text style={styles.sheetTitle}>
          {s.emoji} {s.name}
        </Text>
        <Pressable onPress={onClose} hitSlop={10}>
          <Ionicons name="close" size={24} color={colors.sub} />
        </Pressable>
      </View>
      <View style={styles.sheetArt}>
        {firstFound ? (
          <GrowingTreeArt water={10} type={s.id} color={colorId} width={170} height={170} />
        ) : (
          <Text style={styles.bigQ}>？</Text>
        )}
        {current?.rare && (
          <View style={styles.rareTag}>
            <Text style={styles.rareText}>{t('✨ レア', '✨ Rare')}</Text>
          </View>
        )}
      </View>
      <Text style={styles.desc}>{s.desc}</Text>
      <View style={styles.infoRow}>
        <View style={styles.info}>
          <Text style={styles.infoLabel}>{t('花言葉', 'Meaning')}</Text>
          <Text style={styles.infoValue}>{t(`「${s.meaning}」`, `"${s.meaning}"`)}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.infoLabel}>{t('植えた数', 'Planted')}</Text>
          <Text style={styles.infoValue}>{s.count}{t('本', '')}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.infoLabel}>{t('はじめて', 'First')}</Text>
          <Text style={styles.infoValue}>{s.first ? shortDate(s.first) : '—'}</Text>
        </View>
      </View>

      <Text style={styles.colorsTitle}>
        {t('色', 'Colors')} {s.found}/{s.colors.length}
      </Text>
      <View style={styles.colorList}>
        {s.colors.map((c) => {
          const found = c.count > 0;
          return (
            <Pressable
              key={c.id}
              disabled={!found}
              onPress={() => setColorId(c.id)}
              style={[styles.colorItem, colorId === c.id && styles.colorItemOn]}
            >
              <Swatch c={c} size={22} />
              <Text style={[styles.colorName, !found && { color: colors.faint }]}>
                {found ? c.name : c.rare ? t('レア？', 'Rare?') : '???'}
              </Text>
              {found && <Text style={styles.colorCount}>×{c.count}</Text>}
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>
        {missing > 0
          ? t(`まだ見つけていない色が ${missing} 色あります。何度も育てて、ぜんぶ集めよう！`, `${missing} colors left to find. Grow it again and collect them all!`)
          : t('この種類はコンプリート！🎉', 'This one is complete! 🎉')}
      </Text>
    </View>
  );
}

// 図鑑：育てた花と木を、色ごとに集める
export default function ZukanScreen() {
  const { forest, premium, flagDaily } = useStudy();
  // ミッション「図鑑をひらく」
  useEffect(() => {
    flagDaily('zukan');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(null);
  const dex = dexSummary(forest);
  const title = dexTitle(dex.ratio);
  const species = dex.species.filter((s) => filter === 'all' || s.kind === filter);
  const opened = dex.species.find((s) => s.id === openId);
  const rareFound = dex.species.reduce((n, s) => n + s.colors.filter((c) => c.rare && c.count > 0).length, 0);
  const rareTotal = dex.species.reduce((n, s) => n + s.colors.filter((c) => c.rare).length, 0);
  const complete = dex.species.filter((s) => s.found === s.colors.length).length;

  return (
    <>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>{title.name}</Text>
          <Text style={styles.heroPct}>
            {Math.floor(dex.ratio * 100)}
            <Text style={styles.heroPctUnit}>%</Text>
          </Text>
          <ProgressBar progress={dex.ratio} color="#FFD54A" height={10} />
          <Text style={styles.heroSub}>
            {dex.found} / {dex.total} {t('を発見', 'found')}
            {title.next
              ? t(` · あと${Math.ceil(title.next.ratio * dex.total) - dex.found}こで「${title.next.name}」`, ` · ${Math.ceil(title.next.ratio * dex.total) - dex.found} more for "${title.next.name}"`)
              : t(' · コンプリート！', ' · Complete!')}
          </Text>
          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNum}>{complete}</Text>
              <Text style={styles.heroStatLabel}>{t('コンプリート種類', 'Completed')}</Text>
            </View>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNum}>
                {rareFound}/{rareTotal}
              </Text>
              <Text style={styles.heroStatLabel}>{t('✨ レア', '✨ Rare')}</Text>
            </View>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatNum}>{forest.length}</Text>
              <Text style={styles.heroStatLabel}>{t('植えた数', 'Planted')}</Text>
            </View>
          </View>
        </View>

        <View style={styles.filters}>
          {[
            ['all', t('すべて', 'All')],
            ['flower', t('花', 'Flowers')],
            ['tree', t('木', 'Trees')],
          ].map(([id, label]) => (
            <Pressable key={id} onPress={() => setFilter(id)} style={[styles.filter, filter === id && styles.filterOn]}>
              <Text style={[styles.filterText, filter === id && { color: '#fff' }]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.grid}>
          {species.map((s, i) => {
            const found = s.found > 0;
            const done = s.found === s.colors.length;
            const shown = s.colors.find((c) => c.count > 0)?.id;
            const open = isUnlocked(s.id, forest.length, premium);
            return (
              <Pressable key={s.id} onPress={() => setOpenId(s.id)} style={({ pressed }) => [styles.card, done && styles.cardDone, pressed && { opacity: 0.85 }]}>
                <Text style={styles.no}>No.{String(dex.species.indexOf(s) + 1).padStart(2, '0')}</Text>
                {done && <Text style={styles.crown}>👑</Text>}
                <View style={styles.cardArt}>
                  {found ? (
                    <GrowingTreeArt water={10} type={s.id} color={shown} width={92} height={92} />
                  ) : (
                    <Text style={styles.cardQ}>？</Text>
                  )}
                </View>
                <Text style={styles.cardName}>{found ? s.name : '???'}</Text>
                <View style={styles.swatches}>
                  {s.colors.map((c) => (
                    <Swatch key={c.id} c={c} size={12} />
                  ))}
                </View>
                {!found && (
                  <Text style={styles.cardHint}>{open ? t('育てると登録', 'Grow it to add') : t(`あと${UNLOCK_AT[s.id] - forest.length}本で種が解放`, `Plant ${UNLOCK_AT[s.id] - forest.length} more to unlock`)}</Text>
                )}
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.section}>{t('称号', 'Titles')}</Text>
        <View style={styles.titles}>
          {DEX_TITLES.map((t) => {
            const got = dex.ratio >= t.ratio - 1e-9;
            return (
              <View key={t.name} style={styles.titleRow}>
                <Ionicons name={got ? 'ribbon' : 'ribbon-outline'} size={18} color={got ? '#E0A100' : colors.faint} />
                <Text style={[styles.titleName, !got && { color: colors.faint }]}>{t.name}</Text>
                <Text style={styles.titlePct}>{Math.round(t.ratio * 100)}%</Text>
              </View>
            );
          })}
        </View>

        <Pressable onPress={() => router.push('/seeds')} style={({ pressed }) => [styles.seedBtn, pressed && { opacity: 0.85 }]}>
          <Ionicons name="leaf" size={18} color="#fff" />
          <Text style={styles.seedBtnText}>{t('次に育てる種をえらぶ', 'Choose your next seed')}</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={!!opened} transparent animationType="slide" onRequestClose={() => setOpenId(null)}>
        <Pressable style={styles.backdrop} onPress={() => setOpenId(null)}>
          <Pressable onPress={() => {}}>{opened && <Detail key={opened.id} s={opened} onClose={() => setOpenId(null)} />}</Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  hero: {
    backgroundColor: '#1F6B4A',
    borderRadius: 20,
    padding: 16,
    gap: 6,
  },
  heroTitle: {
    color: '#FFE89A',
    fontSize: 14,
    fontWeight: '800',
  },
  heroPct: {
    color: '#fff',
    fontSize: 40,
    fontWeight: '900',
  },
  heroPctUnit: {
    fontSize: 18,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    fontWeight: '600',
  },
  heroStats: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  heroStat: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  heroStatNum: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '900',
  },
  heroStatLabel: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '600',
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    marginBottom: 10,
  },
  filter: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  filterOn: {
    backgroundColor: colors.accent,
  },
  filterText: {
    fontWeight: '800',
    fontSize: 13,
    color: colors.sub,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  card: {
    width: '47%',
    flexGrow: 1,
    maxWidth: '50%',
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardDone: {
    borderColor: '#F2C230',
    backgroundColor: '#FFFBEA',
  },
  no: {
    position: 'absolute',
    top: 8,
    left: 10,
    fontSize: 11,
    fontWeight: '800',
    color: colors.faint,
  },
  crown: {
    position: 'absolute',
    top: 6,
    right: 8,
    fontSize: 16,
  },
  cardArt: {
    height: 96,
    justifyContent: 'center',
  },
  cardQ: {
    fontSize: 46,
    fontWeight: '900',
    color: colors.border,
  },
  cardName: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  swatches: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 4,
    marginTop: 6,
  },
  swatch: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  swatchEmpty: {
    backgroundColor: colors.track,
  },
  swatchRare: {
    borderColor: '#E0A100',
    borderWidth: 1.5,
  },
  swatchQ: {
    color: colors.faint,
    fontWeight: '900',
  },
  cardHint: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.faint,
    marginTop: 4,
  },
  section: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginTop: 20,
    marginBottom: 8,
  },
  titles: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleName: {
    flex: 1,
    fontWeight: '700',
    fontSize: 14,
    color: colors.text,
  },
  titlePct: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.sub,
  },
  seedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 16,
    paddingVertical: 13,
    marginTop: 18,
  },
  seedBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    paddingBottom: 34,
    gap: 10,
  },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.text,
  },
  sheetArt: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    borderRadius: 18,
    height: 180,
  },
  bigQ: {
    fontSize: 80,
    fontWeight: '900',
    color: colors.border,
  },
  rareTag: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FFF3C4',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  rareText: {
    fontWeight: '900',
    color: '#B07D00',
    fontSize: 12,
  },
  desc: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    gap: 8,
  },
  info: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 12,
    padding: 8,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.sub,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  colorsTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
  },
  colorList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.bg,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  colorItemOn: {
    borderColor: colors.accent,
  },
  colorName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  colorCount: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.sub,
  },
  hint: {
    fontSize: 12,
    color: colors.sub,
    fontWeight: '600',
  },
});
