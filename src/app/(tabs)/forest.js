import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Alert } from '../../lib/alert';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStudy } from '../../state/StudyContext';
import { ProgressBar } from '../../components/ui';
import TreeView from '../../components/TreeView';
import ForestScene from '../../components/ForestScene';
import Forest3D, { Tree3D } from '../../components/Forest3D';
import { colors } from '../../lib/theme';
import { WATER_TO_COMPLETE } from '../../lib/config';
import { getStage, getTreeType, STAGE_STEPS } from '../../lib/treeStages';
import { dexSummary, dexTitle, getColor } from '../../lib/collection';
import { FOREST_LEVELS, forestLevel, timeOfDayNow } from '../../lib/three/forestWorld';
import { savePhoto, sharePhoto } from '../../lib/photo';
import { claimableCount, COIN, dayKeyOf, GOLDEN_INTERVAL, SEASONS, seasonOf, WEATHERS, weatherOf } from '../../lib/fun';
import { t } from '../../lib/i18n';

function shortDate(ms) {
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function hm(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return t(h ? `${h}時間${m ? `${m}分` : ''}` : `${m}分`, h ? `${h}h ${m ? `${m}m` : ''}` : `${m} min`);
}

const TIME_ICONS = { morning: 'partly-sunny', day: 'sunny', evening: 'cloudy-night', night: 'moon' };

const TIME_OPTIONS = [
  { id: 'auto', get label() { return t('自動', 'Auto'); } },
  { id: 'morning', get label() { return t('朝', 'Morning'); } },
  { id: 'day', get label() { return t('昼', 'Day'); } },
  { id: 'evening', get label() { return t('夕方', 'Evening'); } },
  { id: 'night', get label() { return t('夜', 'Night'); } },
];

// タップした花のカード：種類・花言葉・植えた日・その花を咲かせるまでに勉強した時間・名前
function FlowerCard({ flower, index, minutes, onClose, onRename }) {
  const plant = getTreeType(flower.type);
  const [name, setName] = useState(flower.name ?? '');
  const [editing, setEditing] = useState(false);
  return (
    <View style={styles.flowerCard}>
      <View style={styles.flowerTop}>
        <Text style={styles.flowerEmoji}>{plant.emoji}</Text>
        <View style={{ flex: 1 }}>
          {editing ? (
            <TextInput
              value={name}
              onChangeText={setName}
              autoFocus
              maxLength={16}
              placeholder={t('名前をつけよう', 'Give it a name')}
              placeholderTextColor={colors.sub}
              onSubmitEditing={() => {
                onRename(name.trim());
                setEditing(false);
              }}
              onBlur={() => {
                onRename(name.trim());
                setEditing(false);
              }}
              style={styles.nameInput}
              returnKeyType="done"
            />
          ) : (
            <Pressable onPress={() => setEditing(true)} style={styles.nameRow} hitSlop={6}>
              <Text style={styles.flowerName} numberOfLines={1}>
                {flower.name || plant.name}
              </Text>
              <Ionicons name="pencil" size={14} color={colors.sub} />
            </Pressable>
          )}
          <Text style={styles.flowerMeta}>
            {flower.name ? `${plant.name} · ` : ''}
            {getColor(flower.type, flower.color).rare ? '✨' : ''}
            {getColor(flower.type, flower.color).name} · {t(`${index + 1}本目`, `#${index + 1}`)} · {t(`${shortDate(flower.completedAt)} に植えた`, `planted ${shortDate(flower.completedAt)}`)}
          </Text>
        </View>
        <Pressable onPress={onClose} hitSlop={10}>
          <Ionicons name="close" size={22} color={colors.sub} />
        </Pressable>
      </View>
      <View style={styles.flowerStats}>
        <View style={styles.flowerStat}>
          <Text style={styles.flowerStatLabel}>{t('花言葉', 'Meaning')}</Text>
          <Text style={styles.flowerStatValue}>{t(`「${plant.meaning}」`, `"${plant.meaning}"`)}</Text>
        </View>
        <View style={styles.flowerStat}>
          <Text style={styles.flowerStatLabel}>{t('育てるまでの勉強', 'Study time to grow')}</Text>
          <Text style={styles.flowerStatValue}>{minutes > 0 ? hm(minutes) : '—'}</Text>
        </View>
      </View>
      <Text style={styles.cheer}>{plant.cheer}</Text>
    </View>
  );
}

function TimeSwitch({ value, onChange, dark }) {
  return (
    <View style={[styles.timeSwitch, dark && styles.timeSwitchDark]}>
      {TIME_OPTIONS.map((o) => {
        const on = value === o.id;
        return (
          <Pressable key={o.id} onPress={() => onChange(o.id)} style={[styles.timeBtn, on && styles.timeBtnOn]} hitSlop={4}>
            <Text style={[styles.timeBtnText, dark && { color: '#fff' }, on && styles.timeBtnTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function ForestScreen() {
  const study = useStudy();
  const { tree, forest, sessions, settings, updateSettings, moveForestTree, nameForestTree } = study;
  const { coins = 0, decorations = [], lastGoldenAt = 0, catchGolden, flagDaily, claimLogin } = study;
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState(false);
  const [view3d, setView3d] = useState(true); // 3D（three.js）か、イラスト（2D）か
  const [selectedId, setSelectedId] = useState(null);
  const [panel, setPanel] = useState(false); // 森のようす（レベル・生きもの・図鑑・時間帯）
  const [photo, setPhoto] = useState(null); // 撮った森の写真
  const [toast, setToast] = useState(null); // 「+5 しずく」などの小さなお知らせ
  const toastTimer = useRef(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => {
      clearInterval(id);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);
  const weather = weatherOf();
  const season = seasonOf();
  const goldenReady = now - lastGoldenAt >= GOLDEN_INTERVAL;
  const loginDone = study.daily?.date === dayKeyOf() && study.daily.login;
  const claimable = claimableCount(study);
  // 森の「わたし」：集中中はベンチで読書、休憩中は散歩
  const timerOn = study.timer.status === 'running' || study.stopwatch?.status === 'running';
  const activity = !timerOn ? 'stand' : study.stopwatch?.status === 'running' || study.timer.mode === 'work' ? 'read' : 'walk';

  const showToast = (text) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(text);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };
  const stage = getStage(tree.water, tree.type);
  const level = forestLevel(forest.length);
  // 時間帯は最初から「自動」（いまの時刻に合わせて朝・昼・夕方・夜）
  const timeSetting = settings.forestTime ?? 'auto';
  const timeOfDay = timeSetting === 'auto' ? timeOfDayNow() : timeSetting;

  // 花ごとに「咲かせるまでに勉強した時間」（前の花を植えてから、この花を植えるまで）
  const minutesById = useMemo(() => {
    const sorted = [...sessions].sort((a, b) => a.at - b.at);
    const map = {};
    let from = 0;
    forest.forEach((f) => {
      map[f.id] = sorted.filter((s) => s.at > from && s.at <= f.completedAt).reduce((sum, s) => sum + s.minutes, 0);
      from = f.completedAt;
    });
    return map;
  }, [forest, sessions]);

  const selectedIndex = forest.findIndex((f) => f.id === selectedId);
  const selected = selectedIndex >= 0 ? forest[selectedIndex] : null;
  const dex = dexSummary(forest);
  const plant = getTreeType(tree.type);

  const select = (id) => {
    if (editing) return;
    setSelectedId(id);
    if (id) flagDaily('tap');
  };

  const onGolden = () => {
    if (catchGolden()) {
      setNow(Date.now());
      showToast(t(`🦋 金色のちょうちょをつかまえた！ +${COIN.golden}しずく`, `🦋 You caught the golden butterfly! +${COIN.golden} drops`));
    }
  };

  const onLogin = () => {
    if (claimLogin()) showToast(t(`🎁 ログインボーナス +${COIN.login}しずく`, `🎁 Login bonus +${COIN.login} drops`));
  };

  const actions = [
    { icon: 'book', label: t('図鑑', 'Plant book'), onPress: () => router.push('/zukan') },
    { icon: 'leaf', label: t('種', 'Seeds'), onPress: () => router.push('/seeds') },
    { icon: 'storefront', label: t('ショップ', 'Shop'), onPress: () => router.push('/shop') },
    { icon: 'flag', label: t('ミッション', 'Missions'), badge: claimable, onPress: () => router.push('/missions') },
    { icon: 'menu', label: t('メニュー', 'Menu'), onPress: () => setPanel(true) },
  ];

  // メニューの中のボタン
  const menu = [
    {
      icon: 'move',
      label: editing ? t('並べかえを終える', 'Finish arranging') : t('花や木を並べかえる', 'Arrange plants'),
      short: editing ? t('並べかえ終了', 'Done') : t('並べかえ', 'Arrange'),
      hidden: forest.length === 0,
      onPress: () => {
        setPanel(false);
        setSelectedId(null);
        setEditing((e) => !e);
      },
    },
    {
      icon: view3d ? 'image' : 'cube',
      label: view3d ? t('イラストで見る', 'Illustration view') : t('3Dで見る', '3D view'),
      short: view3d ? t('イラスト', 'Drawing') : '3D',
      onPress: () => {
        setPanel(false);
        setView3d((v) => !v);
      },
    },
    { icon: 'people', label: t('みんなの森・タイムライン', 'Community forests & timeline'), short: t('みんなの森', 'Community'), onPress: () => (setPanel(false), router.push('/community')) },
    {
      icon: settings.accountEmail ? 'person-circle' : 'log-in',
      label: settings.accountEmail ? t('アカウント（ログイン中）', 'Account (signed in)') : t('ログイン・アカウント登録', 'Sign in / sign up'),
      short: settings.accountEmail ? t('アカウント', 'Account') : t('ログイン', 'Sign in'),
      onPress: () => (setPanel(false), router.push('/account')),
    },
  ].filter((a) => !a.hidden);

  // 投稿：確認の画面を閉じ終わってから、投稿の画面を開く
  const postPhoto = () => {
    const uri = photo;
    setPhoto(null);
    setTimeout(() => router.push({ pathname: '/community/new', params: { photo: uri, from: 'forest' } }), 350);
  };

  // ほかのアプリでシェア。確認の画面は開いたまま、シェアが終わってから閉じる
  // （画面を閉じている最中にシェアを開くと、iPhone ではシェアの画面が出ないことがあるため）
  const [photoBusy, setPhotoBusy] = useState(false);
  const onSharePhoto = async () => {
    if (photoBusy) return;
    setPhotoBusy(true);
    try {
      const r = await sharePhoto(photo);
      if (r === 'unavailable') Alert.alert(t('この端末ではシェアできません', "Sharing isn't available on this device"));
      else if (r === 'downloaded') showToast(t('写真をダウンロードしました', 'Photo downloaded'));
      else setPhoto(null);
    } catch (e) {
      Alert.alert(t('シェアできませんでした', "Couldn't share"), String(e?.message ?? e));
    } finally {
      setPhotoBusy(false);
    }
  };

  // 写真アプリに保存
  const onSavePhoto = async () => {
    if (photoBusy) return;
    setPhotoBusy(true);
    try {
      const r = await savePhoto(photo);
      if (r === 'saved') {
        setPhoto(null);
        showToast(t('📸 写真アプリに保存しました', '📸 Saved to Photos'));
      } else if (r === 'downloaded') showToast(t('写真をダウンロードしました', 'Photo downloaded'));
      else if (r === 'denied') Alert.alert(t('写真への保存が許可されていません', 'No permission to save photos'), t('設定アプリで、写真へのアクセスを許可してください', 'Allow photo access in the Settings app'));
      else Alert.alert(t('保存できませんでした', "Couldn't save"));
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      {/* 森を画面いっぱいに */}
      {view3d ? (
        <Forest3D
          forest={forest}
          editing={editing}
          onMove={moveForestTree}
          onSelect={select}
          selectedId={selectedId}
          timeOfDay={timeOfDay}
          onPhoto={(uri) => {
            setPhoto(uri);
            flagDaily('photo');
          }}
          weather={weather}
          season={season}
          decorations={decorations}
          goldenReady={goldenReady}
          onGolden={onGolden}
          avatar={settings.avatar}
          activity={activity}
          height="100%"
          style={styles.fill}
          toolsTop={insets.top + 70}
        />
      ) : (
        <View style={[styles.fill, styles.flat, { paddingTop: insets.top + 80 }]}>
          <ForestScene forest={forest} editing={editing} onMove={moveForestTree} />
        </View>
      )}

      {/* 上：小さく、森の名前・本数・しずく・天気だけ */}
      <View style={[styles.top, { top: insets.top + 8 }]} pointerEvents="box-none">
        <Pressable onPress={() => setPanel(true)} style={({ pressed }) => [styles.titlePill, pressed && { opacity: 0.85 }]} hitSlop={6}>
          <View style={styles.lv}>
            <Text style={styles.lvText}>Lv.{level.level}</Text>
          </View>
          <Text style={styles.title} numberOfLines={1}>
            {t(`わたしの森 · ${forest.length}本`, `My forest · ${forest.length}`)}
          </Text>
        </Pressable>
        <View style={styles.chipRow}>
          <Pressable onPress={() => router.push('/shop')} style={[styles.timeChip, styles.coinChip]} hitSlop={6}>
            <Text style={styles.coinChipText}>💧 {coins}</Text>
          </Pressable>
          {view3d && (
            <Pressable onPress={() => setPanel(true)} style={styles.timeChip} hitSlop={6}>
              <Ionicons name={TIME_ICONS[timeOfDay]} size={13} color="#fff" />
              <Text style={styles.timeChipText}>
                {SEASONS[season].emoji} {WEATHERS[weather].label}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* 下：ふだんは「メニュー」ボタンだけ。タップしたものの情報や、並べかえ中の案内はここに出る */}
      <View style={styles.bottom} pointerEvents="box-none">
        {toast && (
          <View style={styles.toast} pointerEvents="none">
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        )}
        {selected && (
          <FlowerCard
            key={selected.id}
            flower={selected}
            index={selectedIndex}
            minutes={minutesById[selected.id] ?? 0}
            onClose={() => setSelectedId(null)}
            onRename={(name) => nameForestTree(selected.id, name)}
          />
        )}
        {editing && (
          <View style={styles.editBanner}>
            <Text style={styles.editBannerText}>{t('花や木をドラッグして、好きな場所に植えかえよう', 'Drag your plants to move them anywhere')}</Text>
            <Pressable onPress={() => setEditing(false)} style={styles.doneBtn}>
              <Text style={styles.doneText}>{t('完了', 'Done')}</Text>
            </Pressable>
          </View>
        )}
        {!selected && !editing && (
          <View style={styles.fabRow} pointerEvents="box-none">
            <Pressable onPress={() => setPanel(true)} style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.95 }] }]}>
              <Ionicons name="grid" size={20} color="#fff" />
              <Text style={styles.fabText}>{t('メニュー', 'Menu')}</Text>
              {claimable > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{claimable}</Text>
                </View>
              )}
            </Pressable>
          </View>
        )}
      </View>

      {/* 撮った森の写真：投稿するか、シェアするか */}
      <Modal visible={!!photo} transparent animationType="fade" onRequestClose={() => setPhoto(null)}>
        <View style={styles.photoBackdrop}>
          <View style={styles.photoCard}>
            {photo && <Image source={{ uri: photo }} style={styles.photoImage} resizeMode="cover" />}
            <Text style={styles.photoTitle}>{t('森の写真が撮れました 📸', 'Photo taken 📸')}</Text>
            <Pressable onPress={postPhoto} style={({ pressed }) => [styles.photoBtn, pressed && { opacity: 0.85 }]}>
              <Ionicons name="chatbubble-ellipses" size={18} color="#fff" />
              <Text style={styles.photoBtnText}>{t('勉強の記録といっしょに投稿', 'Post with my study record')}</Text>
            </Pressable>
            <Pressable
              onPress={onSharePhoto}
              disabled={photoBusy}
              style={({ pressed }) => [styles.photoBtn, styles.photoBtnSub, (pressed || photoBusy) && { opacity: 0.6 }]}
            >
              <Ionicons name="share-outline" size={18} color={colors.accent} />
              <Text style={[styles.photoBtnText, { color: colors.accent }]}>{t('ほかのアプリでシェア', 'Share to other apps')}</Text>
            </Pressable>
            <Pressable
              onPress={onSavePhoto}
              disabled={photoBusy}
              style={({ pressed }) => [styles.photoBtn, styles.photoBtnSub, (pressed || photoBusy) && { opacity: 0.6 }]}
            >
              <Ionicons name="download-outline" size={18} color={colors.accent} />
              <Text style={[styles.photoBtnText, { color: colors.accent }]}>{t('写真アプリに保存', 'Save to Photos')}</Text>
            </Pressable>
            <Pressable onPress={() => setPhoto(null)} hitSlop={8}>
              <Text style={styles.photoCancel}>{t('やめる', 'Cancel')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* 森のようす */}
      <Modal visible={panel} transparent animationType="slide" onRequestClose={() => setPanel(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPanel(false)}>
          <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]} onPress={() => {}}>
            <View style={styles.sheetHandle} />
            <ScrollView contentContainerStyle={{ gap: 14 }} showsVerticalScrollIndicator={false}>
              <Pressable
                onPress={() => {
                  setPanel(false);
                  router.push('/seeds');
                }}
                style={({ pressed }) => [styles.growCard, pressed && { opacity: 0.9 }]}
              >
                {view3d ? (
                  <Tree3D type={tree.type} color={tree.color} water={tree.water} size={58} />
                ) : (
                  <TreeView water={tree.water} type={tree.type} color={tree.color} scale={0.32} />
                )}
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.growLabel}>{plant.kind === 'tree' ? t('いま育てている木', 'Growing tree') : t('いま育てている花', 'Growing flower')}</Text>
                  <Text style={styles.growName} numberOfLines={1}>
                    {t(`${plant.name}の${stage.name}`, `${plant.name} · ${stage.name}`)}
                    <Text style={styles.growColor}>
                      {'  '}
                      {tree.water >= STAGE_STEPS[4] ? t(`${getColor(tree.type, tree.color).name}が咲いた！`, `${getColor(tree.type, tree.color).name} bloomed!`) : t('何色が咲くかな？', 'What color will bloom?')}
                    </Text>
                  </Text>
                  <ProgressBar progress={tree.water / WATER_TO_COMPLETE} color={colors.water} height={7} />
                  <Text style={styles.growSub}>
                    {t('水やり', 'Water')} {tree.water}/{WATER_TO_COMPLETE} · {tree.water >= WATER_TO_COMPLETE ? t('満開です！', 'In full bloom!') : tree.water === 0 ? t('タップで種をえらぶ', 'Tap to choose a seed') : t('勉強すると育ちます', 'Grows as you study')}
                  </Text>
                </View>
              </Pressable>
              {tree.water >= WATER_TO_COMPLETE && (
                <Pressable
                  onPress={() => {
                    setPanel(false);
                    study.plantTree();
                  }}
                  style={({ pressed }) => [styles.plantNow, pressed && { opacity: 0.85 }]}
                >
                  <Text style={styles.plantNowText}>{t('🌷 満開の花を森に植える', '🌷 Plant your bloom in the forest')}</Text>
                </Pressable>
              )}

              {!loginDone && (
                <Pressable onPress={onLogin} style={({ pressed }) => [styles.loginBanner, pressed && { opacity: 0.85 }]}>
                  <Text style={styles.loginEmoji}>🎁</Text>
                  <Text style={styles.loginText}>{t('今日のログインボーナス', "Today's login bonus")} 💧{COIN.login}</Text>
                  <Text style={styles.loginBtn}>{t('受けとる', 'Claim')}</Text>
                </Pressable>
              )}

              <View style={styles.grid}>
                {[...actions.filter((x) => x.icon !== 'menu'), ...menu].map((x) => (
                  <Pressable
                    key={x.label}
                    onPress={() => {
                      setPanel(false);
                      x.onPress();
                    }}
                    style={({ pressed }) => [styles.gridItem, pressed && { backgroundColor: colors.track }]}
                  >
                    <View style={styles.actionIcon}>
                      <Ionicons name={x.icon} size={22} color={colors.accent} />
                      {x.badge > 0 && (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{x.badge}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.gridLabel} numberOfLines={2}>
                      {x.short ?? x.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.levelBox}>
                <View style={styles.levelBadge}>
                  <Text style={styles.levelBadgeText}>Lv.{level.level}</Text>
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.levelName}>{level.name}</Text>
                  {level.next ? (
                    <>
                      <ProgressBar progress={(forest.length - level.min) / (level.next.min - level.min)} color={colors.accent} height={8} />
                      <Text style={styles.levelNext}>
                        {t(
                          `あと${level.next.min - forest.length}本で「${level.next.name}」· ${level.next.unlock}がやってくる`,
                          `${level.next.min - forest.length} more to "${level.next.name}" · ${level.next.unlock} will come`
                        )}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.levelNext}>{t('最高レベル！森に虹がかかっています', 'Max level! A rainbow shines over your forest')}</Text>
                  )}
                </View>
              </View>

              <View>
                <Text style={styles.sheetTitle}>{t('時間帯', 'Time of day')}</Text>
                <TimeSwitch value={timeSetting} onChange={(v) => updateSettings({ forestTime: v })} />
                <Text style={styles.hint}>{t('「自動」だと、いまの時刻に合わせて朝・昼・夕方・夜に変わります', 'Auto follows the current time: morning, day, evening, night')}</Text>
              </View>

              <View>
                <Text style={styles.sheetTitle}>{t('森にやってくる生きもの', 'Visitors to your forest')}</Text>
                {FOREST_LEVELS.map((l, i) => {
                  const open = forest.length >= l.min;
                  return (
                    <View key={l.name} style={styles.unlockRow}>
                      <Ionicons name={open ? 'checkmark-circle' : 'lock-closed'} size={18} color={open ? colors.accent : colors.sub} />
                      <Text style={[styles.unlockText, !open && { color: colors.sub }]}>
                        Lv.{i + 1} {l.name}：{l.unlock}
                      </Text>
                      <Text style={styles.unlockMin}>{t(`${l.min}本`, `${l.min}`)}</Text>
                    </View>
                  );
                })}
              </View>

              <Pressable
                onPress={() => {
                  setPanel(false);
                  router.push('/zukan');
                }}
                style={styles.dexRow}
              >
                <Ionicons name="book" size={20} color="#E0A100" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.dexTitle}>
                    {t('図鑑', 'Plant book')} {Math.floor(dex.ratio * 100)}% · {dexTitle(dex.ratio).name}
                  </Text>
                  <ProgressBar progress={dex.ratio} color="#E0A100" height={6} />
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.sub} />
              </Pressable>
              {forest.length > 0 && <Text style={styles.hint}>{t('最後に植えた日：', 'Last planted: ')}{shortDate(forest.at(-1).completedAt)}</Text>}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  plantNow: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  plantNowText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  screen: {
    flex: 1,
    backgroundColor: '#7DB653', // 森の地面と同じ色（すき間ができても目立たない）
  },
  fill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 0,
    backgroundColor: '#7DB653',
  },
  flat: {
    backgroundColor: '#E9F6FC',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  top: {
    position: 'absolute',
    left: 12,
    right: 58,
    gap: 8,
    alignItems: 'flex-start',
  },
  titlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(18,40,28,0.5)',
    borderRadius: 18,
    paddingLeft: 4,
    paddingRight: 12,
    paddingVertical: 4,
  },
  lv: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lvText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 12,
  },
  title: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 14,
  },
  fabRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 26,
    paddingHorizontal: 18,
    height: 52,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  fabText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 15,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
  },
  gridItem: {
    width: '25%',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 14,
  },
  gridLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
  },
  titleSub: {
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
    fontSize: 11,
    marginTop: 1,
  },
  miniTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginTop: 5,
    overflow: 'hidden',
  },
  miniFill: {
    height: 4,
    backgroundColor: '#9BE3B8',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  coinChip: {
    backgroundColor: 'rgba(42,127,184,0.85)',
  },
  coinChipText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '900',
  },
  toast: {
    alignSelf: 'center',
    backgroundColor: 'rgba(20,28,22,0.85)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  toastText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 13,
  },
  loginBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF6E0',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  loginEmoji: {
    fontSize: 20,
  },
  loginText: {
    flex: 1,
    fontWeight: '800',
    fontSize: 14,
    color: colors.text,
  },
  loginBtn: {
    color: '#fff',
    backgroundColor: '#E0A100',
    overflow: 'hidden',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    fontWeight: '900',
    fontSize: 13,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: '#FF5A5F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '900',
  },
  menuList: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E3F3EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(18,40,28,0.45)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  timeChipText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  bottom: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
    gap: 8,
  },
  growCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.bg,
    borderRadius: 18,
    padding: 8,
    paddingRight: 12,
  },
  growLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.sub,
  },
  growName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  growColor: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
  },
  growSub: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.sub,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 18,
    paddingVertical: 8,
  },
  action: {
    alignItems: 'center',
    gap: 3,
    minWidth: 54,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E3F3EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconOn: {
    backgroundColor: colors.accent,
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.text,
  },
  editBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.break,
    borderRadius: 16,
    padding: 12,
  },
  editBannerText: {
    flex: 1,
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  doneBtn: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  doneText: {
    color: colors.break,
    fontWeight: '900',
  },
  timeSwitch: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: colors.bg,
    borderRadius: 14,
    padding: 3,
  },
  timeSwitchDark: {
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  timeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 11,
  },
  timeBtnOn: {
    backgroundColor: colors.accent,
  },
  timeBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.sub,
  },
  timeBtnTextOn: {
    color: '#fff',
  },
  flowerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  flowerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  flowerEmoji: {
    fontSize: 34,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  flowerName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    flexShrink: 1,
  },
  nameInput: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.text,
    borderBottomWidth: 1.5,
    borderColor: colors.accent,
    paddingVertical: 2,
  },
  flowerMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sub,
    marginTop: 2,
  },
  flowerStats: {
    flexDirection: 'row',
    gap: 8,
  },
  flowerStat: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 12,
    padding: 10,
  },
  flowerStatLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.sub,
  },
  flowerStatValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  cheer: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
  },
  photoBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  photoCard: {
    alignSelf: 'stretch',
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 16,
    gap: 10,
    alignItems: 'center',
  },
  photoImage: {
    alignSelf: 'stretch',
    aspectRatio: 3 / 4,
    borderRadius: 14,
    backgroundColor: colors.track,
  },
  photoTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  photoBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 12,
  },
  photoBtnSub: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  photoBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 15,
  },
  photoCancel: {
    color: colors.sub,
    fontWeight: '700',
    marginTop: 4,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '80%',
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
  },
  levelBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  levelBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 15,
  },
  levelName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  levelNext: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.sub,
  },
  unlockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
  },
  unlockText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  unlockMin: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.sub,
  },
  dexRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFBEA',
    borderRadius: 14,
    padding: 12,
  },
  dexTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  hint: {
    fontSize: 12,
    color: colors.sub,
    marginTop: 8,
  },
});
