import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { DEFAULT_SETTINGS, DEFAULT_SUBJECTS, WATER_TO_COMPLETE } from '../lib/config';
import { SUBJECT_COLORS } from '../lib/theme';
import { loadState, saveState } from '../lib/storage';
import {
  cancelDailyReminder,
  cancelTimerEnd,
  ensureNotificationPermission,
  scheduleDailyReminder,
  scheduleTimerEnd,
} from '../lib/notifications';
import { dayKey } from '../lib/stats';
import { earnedBadgeIds } from '../lib/badges';
import { randomBreakMessage } from '../lib/messages';
import { syncWidget } from '../lib/widgetSync';
import { checkPremium } from '../lib/purchases';
import { COMMUNITY_READY, deletePost, postSession, publishForest, uploadUserData } from '../lib/community';
import { getStage, isFlower, normalizeType } from '../lib/treeStages';
import { getColor, isNewEntry, isNewSpecies, rollColor } from '../lib/collection';
import { setLang, t } from '../lib/i18n';
import { COIN, dayKeyOf, getShopItem, GOLDEN_INTERVAL, weatherOf } from '../lib/fun';

// アプリ全体のデータ。この形のまま端末に保存される
const INITIAL = {
  settings: DEFAULT_SETTINGS,
  premium: false,
  timer: { mode: 'work', status: 'idle', endAt: null, pausedRemaining: null, cycle: 0 },
  tree: { water: 0, type: 'tulip', color: 'red' }, // color: 咲く色（collection.js）
  // しずくコイン・ショップ・毎日のミッション（lib/fun.js）
  coins: 0,
  items: {}, // 持っているどうぐ { fertilizer: 2, luckySeed: 1 }
  decorations: [], // 買った森の飾りの id
  lucky: false, // 幸運のおまもりを使っている（次の色がレアになりやすい）
  daily: { date: null, flags: {}, claimed: {}, login: false }, // 今日のミッションの進みぐあい
  lastGoldenAt: 0, // 金色のちょうちょをつかまえた時刻
  forest: [], // 育てきった花や木（森に植えたもの） [{ id, type, color, completedAt, pos?, name? }]
  sessions: [], // 勉強記録 [{ id, at, date, minutes, subjectId, materialId?, memo?, kind?: 'stopwatch', manual? }]
  materials: [], // 教材 [{ id, name, subjectId, totalPages, page, createdAt, done? }]
  currentMaterialId: null,
  // ストップウォッチ（ポモドーロではなく、好きな長さで測る）
  stopwatch: { status: 'idle', startedAt: null, elapsed: 0 }, // elapsed: 一時停止までにたまった秒数
  subjects: DEFAULT_SUBJECTS,
  currentSubjectId: DEFAULT_SUBJECTS[0].id,
  todos: [], // 今日やること [{ id, text, done, repeat? }]（repeat: 毎日くり返す）
  todosDate: null, // やることリストを最後に整えた日（日付が変わったら、完了したものを片づける）
  notes: {}, // 日ごとのメモ { 'YYYY-MM-DD': 'テキスト' }
  exam: null, // 試験・目標日 { name, date, targetHours, startDate }
  guideDismissed: false, // 「使い方」を閉じたか
};

// 保存してあったデータ（古い版のデータや、読み込んだバックアップもふくむ）を、いまの形にそろえる。
// 足りないものは最初の値で補い、もう無い科目・教材・色を指していたら直す
function mergeSaved(saved) {
  const list = (v) => (Array.isArray(v) ? v : []);
  const subjects = list(saved.subjects).filter((x) => x && x.id).length ? list(saved.subjects).filter((x) => x && x.id) : DEFAULT_SUBJECTS;
  const materials = list(saved.materials).filter((x) => x && x.id);
  // 知らない種類（古いデータなど）は、いちばん最初の種類にする
  const treeType = normalizeType(saved.tree?.type ?? INITIAL.tree.type);
  return {
    ...INITIAL,
    ...saved,
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    timer: { ...INITIAL.timer, ...saved.timer },
    // 満開までの回数を減らしたので、前のデータで多くたまっていても満開でとめる
    tree: {
      ...INITIAL.tree,
      ...saved.tree,
      type: treeType,
      color: getColor(treeType, saved.tree?.color).id,
      water: Math.max(0, Math.min(WATER_TO_COMPLETE, Number(saved.tree?.water) || 0)),
    },
    forest: list(saved.forest)
      .filter((f) => f && f.id)
      .map((f) => {
        const type = normalizeType(f.type);
        return { ...f, type, color: getColor(type, f.color).id };
      }),
    stopwatch: { ...INITIAL.stopwatch, ...saved.stopwatch },
    items: { ...saved.items },
    daily: { ...INITIAL.daily, ...saved.daily },
    coins: Math.max(0, Number(saved.coins) || 0),
    decorations: list(saved.decorations),
    sessions: list(saved.sessions).filter((x) => x && x.id && x.date && Number.isFinite(x.minutes)),
    materials,
    todos: list(saved.todos).filter((x) => x && x.id),
    notes: saved.notes && typeof saved.notes === 'object' ? saved.notes : {},
    subjects,
    currentSubjectId: subjects.some((x) => x.id === saved.currentSubjectId) ? saved.currentSubjectId : subjects[0].id,
    currentMaterialId: materials.some((m) => m.id === saved.currentMaterialId) ? saved.currentMaterialId : null,
  };
}

export function durationOf(mode, settings) {
  if (mode === 'work') return settings.workMinutes * 60;
  if (mode === 'break') return settings.breakMinutes * 60;
  return settings.longBreakMinutes * 60;
}

// いま選んでいる教材（いまの科目のものだけ）
function currentMaterialOf(d) {
  const m = d.materials?.find((x) => x.id === d.currentMaterialId);
  return m && m.subjectId === d.currentSubjectId && !m.done ? m.id : null;
}

// 今日のミッションの記録（日付が変わっていたら新しくする）
function dailyOf(d) {
  const today = dayKeyOf();
  return d.daily?.date === today ? d.daily : { date: today, flags: {}, claimed: {}, login: false };
}

// 水やり n 回分のしずく（雨の日は2倍）
function coinsForWaters(n) {
  return n * COIN.perSet * (weatherOf() === 'rain' ? COIN.rainBonus : 1);
}

// ストップウォッチの経過秒数
export function stopwatchSeconds(sw, now = Date.now()) {
  return sw.status === 'running' ? sw.elapsed + Math.floor((now - sw.startedAt) / 1000) : sw.elapsed;
}

// 日付が変わったら：終わった「1回だけ」のものは消し、「毎日」のものは未完了にもどす
function rollTodos(d) {
  const today = dayKeyOf();
  if (d.todosDate === today) return null;
  return {
    todosDate: today,
    todos: d.todosDate ? d.todos.filter((x) => x.repeat || !x.done).map((x) => (x.repeat ? { ...x, done: false } : x)) : d.todos,
  };
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// 花や木に n 回水をあげる。満開のまま水をもらったら、先に森へ植えてから新しい種に水をあげる
// （満開の花がむだにならず、ちゃんと森に植わるように）
function growTree(d, n) {
  let tree = d.tree;
  let forest = d.forest;
  let lucky = d.lucky;
  let coins = 0;
  const planted = [];
  for (let i = 0; i < n; i++) {
    if (tree.water >= WATER_TO_COMPLETE) {
      planted.push(tree);
      forest = [...forest, { id: newId(), type: tree.type, color: tree.color, completedAt: Date.now() }];
      // boosted: 幸運のおまもりで色を決めたしるし（このあと種を選び直しても、おまもりの効果がつづく）
      tree = { ...tree, water: 0, color: rollColor(tree.type, Math.random, lucky ? 5 : 1), boosted: lucky };
      lucky = false;
      coins += COIN.plant;
    }
    tree = { ...tree, water: tree.water + 1 };
  }
  return { tree, forest, lucky, coins, planted };
}

const StudyContext = createContext(null);

export function useStudy() {
  return useContext(StudyContext);
}

export function StudyProvider({ children }) {
  const [data, setData] = useState(INITIAL);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [newBadges, setNewBadges] = useState([]);
  // お祝いカード { kind: 'stage' | 'forest' | 'badge', stage?, badges: [] }
  const [celebration, setCelebration] = useState(null);
  const [breakMessage, setBreakMessage] = useState(randomBreakMessage);
  // タイマーが時間になった時刻（チャイムを鳴らすのに使う）
  const [timerEndedAt, setTimerEndedAt] = useState(null);

  // ボタンの処理の中で、いつも最新のデータを読めるようにする
  // （描画のたびにここで入れる。あとから入れると、子の画面が先に古いデータを読んでしまう）
  const dataRef = useRef(data);
  // eslint-disable-next-line react-hooks/refs
  dataRef.current = data;

  const { timer, settings } = data;
  // 言語（日本語・英語）。描画の前に切りかえておくと、画面の文がその言語になる
  setLang(settings.language ?? 'ja');

  useEffect(() => {
    loadState().then((saved) => {
      if (saved) setData(mergeSaved(saved));
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    saveState(data);
    syncWidget(data);
  }, [loaded, data]);

  // 起動時に App Store の購入状況を確認する（購入済みならプレミアムにする）
  useEffect(() => {
    if (!loaded) return;
    checkPremium().then((owned) => {
      if (owned) setData((d) => (d.premium ? d : { ...d, premium: true }));
    });
  }, [loaded]);

  // タイマーが動いている間だけ、時計を進める
  useEffect(() => {
    if (timer.status !== 'running' && data.stopwatch.status !== 'running') return;
    // 止まっている間は時計も止めているので、動きだした瞬間に合わせ直す（合わせないと、残り時間が一瞬ずれる）
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [timer.status, data.stopwatch.status]);

  // アプリに戻ってきたらすぐ時計を合わせる。日付が変わっていたら、やることリストを整える
  useEffect(() => {
    if (!loaded) return;
    const roll = () => {
      const patch = rollTodos(dataRef.current);
      if (patch) setData((d) => ({ ...d, ...rollTodos(d) }));
    };
    roll();
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      setNow(Date.now());
      roll();
    });
    return () => sub.remove();
  }, [loaded]);

  // 森を公開しているときは、木や記録が変わったら少し待ってからサーバーに送る
  const totalMinutes = data.sessions.reduce((sum, s) => sum + s.minutes, 0);
  useEffect(() => {
    if (!loaded || !COMMUNITY_READY || !settings.shareForest || !settings.nickname) return;
    const id = setTimeout(() => {
      publishForest(dataRef.current, dataRef.current.settings.nickname).catch(() => {});
    }, 3000);
    return () => clearTimeout(id);
  }, [loaded, settings.shareForest, settings.nickname, data.forest, data.tree.water, data.tree.type, totalMinutes]);

  // 勉強の記録をタイムラインに流す（新しい記録・直した記録を送る。消した記録は取り消す）
  const sentSessions = useRef(null);
  useEffect(() => {
    if (!loaded) return;
    const d = dataRef.current;
    const now = new Map(d.sessions.map((s) => [s.id, s]));
    const before = sentSessions.current;
    sentSessions.current = now;
    // 起動したときの記録は送らない（前回までに送ってある）
    if (!before) return;
    const st = d.settings;
    if (!COMMUNITY_READY || !st.shareStudy || !st.nickname) return;
    const opts = { subjects: d.subjects, materials: d.materials, nickname: st.nickname, includeMemo: st.shareMemo };
    for (const [id, s] of now) {
      const old = before.get(id);
      // 手で追加した過去の記録は流さない
      if (s.manual) continue;
      if (!old || old.minutes !== s.minutes || old.memo !== s.memo || old.subjectId !== s.subjectId || old.materialId !== s.materialId) {
        postSession(s, opts).catch(() => {});
      }
    }
    for (const id of before.keys()) {
      if (!now.has(id)) deletePost(id).catch(() => {});
    }
  }, [loaded, data.sessions]);

  // ログインしているときは、記録が変わったら少し待ってから自動でバックアップする
  const [lastBackupAt, setLastBackupAt] = useState(null);
  useEffect(() => {
    if (!loaded || !COMMUNITY_READY || !settings.accountEmail) return;
    const id = setTimeout(() => {
      uploadUserData(dataRef.current)
        .then(() => setLastBackupAt(Date.now()))
        .catch(() => {});
    }, 8000);
    return () => clearTimeout(id);
  }, [loaded, data, settings.accountEmail]);

  // 毎日のリマインダー通知を、設定に合わせて予約・取り消しする
  // 「今日はもう勉強した」日は、今日の分を出さない（勉強したらすぐ取り消す）
  const studiedToday = data.sessions.some((s) => s.date === dayKey());
  const [appActiveAt, setAppActiveAt] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setAppActiveAt(Date.now());
    });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!loaded) return;
    if (settings.reminder) {
      scheduleDailyReminder(settings.reminderHour, settings.reminderMinute, settings.reminderSkipStudied && studiedToday);
    } else cancelDailyReminder();
  }, [loaded, settings.reminder, settings.reminderHour, settings.reminderMinute, settings.reminderSkipStudied, studiedToday, appActiveAt, settings.language]);

  // タイマー中は画面を消さない
  useEffect(() => {
    if ((timer.status !== 'running' && data.stopwatch.status !== 'running') || !settings.keepAwake) return;
    activateKeepAwakeAsync('timer').catch(() => {});
    return () => {
      deactivateKeepAwake('timer').catch(() => {});
    };
  }, [timer.status, data.stopwatch.status, settings.keepAwake]);

  const vibrate = (kind) => {
    if (!dataRef.current.settings.haptics) return;
    if (kind === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.impactAsync(kind === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
  };

  const notifyAt = (endAt, mode) => {
    if (!dataRef.current.settings.notifications) return;
    ensureNotificationPermission().then((ok) => {
      if (ok) scheduleTimerEnd(new Date(endAt), mode);
    });
  };

  const update = (fn) => setData((d) => ({ ...d, ...fn(d) }));
  const setTimer = (patch) => update((d) => ({ timer: { ...d.timer, ...patch } }));

  // 時間になったら次の段階へ
  useEffect(() => {
    if (timer.status !== 'running' || now < timer.endAt) return;
    // アプリを閉じている間に終わっていたときは、開いたときに音を鳴らさない
    // （ここは「時間になった」という出来事への反応なので、この中で状態を変える）
    // （Web 版は、ほかのタブを見ている間は時計が遅れるので、いつも鳴らす）
    if (Platform.OS === 'web' || Date.now() - timer.endAt < 5000) {
      vibrate('success');
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTimerEndedAt(Date.now());
    }
    if (timer.mode === 'work') {
      // endedAt: セットが終わった時刻（水やりが次の日になっても、終わった日の記録にする）
      setTimer({ status: 'needsWater', endAt: null, pausedRemaining: 0, endedAt: timer.endAt });
    } else if (settings.autoStartNext) {
      const endAt = Date.now() + durationOf('work', settings) * 1000;
      notifyAt(endAt, 'work');
      setTimer({ mode: 'work', status: 'running', endAt, pausedRemaining: null, planned: durationOf('work', settings) });
    } else {
      setTimer({ mode: 'work', status: 'idle', endAt: null, pausedRemaining: null });
    }
    // setTimer などは毎回作り直されるが、中身は同じなので並べない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, timer, settings]);

  const remaining =
    timer.status === 'running'
      ? Math.max(0, Math.ceil((timer.endAt - now) / 1000))
      : (timer.pausedRemaining ?? durationOf(timer.mode, settings));

  const checkNewBadges = (before, after) => {
    const prev = earnedBadgeIds(before);
    const added = earnedBadgeIds(after).filter((id) => !prev.includes(id));
    if (added.length) setNewBadges(added);
    return added;
  };

  // 水やりのあとのお祝い。森に植わった花があればそれを、なければ成長した段階を見せる
  const celebrateGrowth = (d, next, planted) => {
    const badges = checkNewBadges(d, next);
    if (planted.length) {
      const p = planted[planted.length - 1];
      setCelebration({
        kind: 'forest',
        auto: true,
        badges,
        count: next.forest.length,
        isTree: !isFlower(p.type),
        type: p.type,
        color: p.color,
        newEntry: isNewEntry(d.forest, p.type, p.color),
        newSpecies: isNewSpecies(d.forest, p.type),
      });
      return;
    }
    const before = getStage(d.tree.water, d.tree.type);
    const after = getStage(next.tree.water, next.tree.type);
    if (before.name !== after.name) {
      setCelebration({ kind: 'stage', stage: after, water: next.tree.water, type: next.tree.type, color: next.tree.color, badges, complete: next.tree.water >= WATER_TO_COMPLETE });
    } else if (badges.length) setCelebration({ kind: 'badge', badges });
  };

  const actions = {
    // ---- タイマー ----
    start() {
      const d = dataRef.current;
      const endAt = Date.now() + remaining * 1000;
      notifyAt(endAt, d.timer.mode);
      vibrate('light');
      // planned: このセットの長さ（のばした分もふくむ）。途中で終えたときの記録に使う
      const planned = d.timer.status === 'idle' ? remaining : (d.timer.planned ?? durationOf(d.timer.mode, d.settings));
      setTimer({ status: 'running', endAt, pausedRemaining: null, planned });
    },
    pause() {
      cancelTimerEnd();
      setTimer({ status: 'paused', endAt: null, pausedRemaining: remaining });
    },
    reset() {
      cancelTimerEnd();
      setTimer({ status: 'idle', endAt: null, pausedRemaining: null });
    },
    skipBreak() {
      cancelTimerEnd();
      setTimer({ mode: 'work', status: 'idle', endAt: null, pausedRemaining: null });
    },
    // 時間をのばす（動いているとき・一時停止中）
    extendTimer(minutes = 5) {
      const d = dataRef.current;
      vibrate('light');
      if (d.timer.status === 'running') {
        const endAt = d.timer.endAt + minutes * 60 * 1000;
        notifyAt(endAt, d.timer.mode);
        setTimer({ endAt, planned: (d.timer.planned ?? durationOf(d.timer.mode, d.settings)) + minutes * 60 });
      } else if (d.timer.status === 'paused') {
        setTimer({ pausedRemaining: (d.timer.pausedRemaining ?? 0) + minutes * 60, planned: (d.timer.planned ?? durationOf(d.timer.mode, d.settings)) + minutes * 60 });
      }
    },
    // 集中のセットを途中で終えて、そこまでの時間を記録する（水やりはなし）。記録した分数を返す
    finishEarly() {
      const d = dataRef.current;
      // もう時間になっていたときなどは -1（記録していない）
      if (d.timer.mode !== 'work' || (d.timer.status !== 'running' && d.timer.status !== 'paused')) return -1;
      const total = durationOf('work', d.settings);
      const left = d.timer.status === 'running' ? Math.max(0, Math.ceil((d.timer.endAt - Date.now()) / 1000)) : d.timer.pausedRemaining ?? total;
      // のばした分もふくめて、実際に集中した時間
      const elapsed = Math.max(0, (d.timer.planned ?? total) - left);
      const minutes = Math.round(elapsed / 60);
      cancelTimerEnd();
      if (minutes < 1) {
        setTimer({ status: 'idle', endAt: null, pausedRemaining: null });
        return 0;
      }
      const session = {
        id: newId(),
        at: Date.now(),
        date: dayKey(),
        minutes,
        subjectId: d.currentSubjectId,
        materialId: currentMaterialOf(d),
        kind: 'partial',
      };
      vibrate('success');
      setData({ ...d, sessions: [...d.sessions, session], timer: { ...d.timer, status: 'idle', endAt: null, pausedRemaining: null } });
      return minutes;
    },
    // 1セット終わったら水やり → 記録して、そのまま休憩を始める
    water() {
      const d = dataRef.current;
      const at = d.timer.endedAt && d.timer.endedAt < Date.now() ? d.timer.endedAt : Date.now();
      const session = {
        id: newId(),
        at,
        date: dayKey(at),
        minutes: Math.max(d.settings.workMinutes, Math.round((d.timer.planned ?? 0) / 60)),
        subjectId: d.currentSubjectId,
        materialId: currentMaterialOf(d),
      };
      const cycle = d.timer.cycle + 1;
      const mode = cycle % d.settings.setsBeforeLongBreak === 0 ? 'longBreak' : 'break';
      const endAt = Date.now() + durationOf(mode, d.settings) * 1000;
      const grown = growTree(d, 1);
      const next = {
        ...d,
        sessions: [...d.sessions, session],
        tree: grown.tree,
        forest: grown.forest,
        lucky: grown.lucky,
        timer: { mode, status: 'running', endAt, pausedRemaining: null, cycle, planned: durationOf(mode, d.settings) },
        coins: (d.coins ?? 0) + coinsForWaters(1) + grown.coins,
      };
      celebrateGrowth(d, next, grown.planted);
      setBreakMessage(randomBreakMessage());
      notifyAt(endAt, mode);
      vibrate('medium');
      setData(next);
    },
    // 開発中だけ使う：3秒後に終わらせる
    debugFinishSoon() {
      setTimer({ status: 'running', endAt: Date.now() + 3000, pausedRemaining: null });
    },

    // ---- ストップウォッチ ----
    stopwatchStart() {
      vibrate('light');
      update((d) => ({ stopwatch: { ...d.stopwatch, status: 'running', startedAt: Date.now() } }));
    },
    stopwatchPause() {
      update((d) => ({ stopwatch: { status: 'paused', startedAt: null, elapsed: stopwatchSeconds(d.stopwatch) } }));
    },
    stopwatchReset() {
      update(() => ({ stopwatch: INITIAL.stopwatch }));
    },
    // 終了して記録する。1セット分の時間ごとに木に水やり。記録した分数を返す
    stopwatchFinish() {
      const d = dataRef.current;
      const minutes = Math.round(stopwatchSeconds(d.stopwatch) / 60);
      if (minutes < 1) {
        update(() => ({ stopwatch: INITIAL.stopwatch }));
        return 0;
      }
      const session = {
        id: newId(),
        at: Date.now(),
        date: dayKey(),
        minutes,
        subjectId: d.currentSubjectId,
        materialId: currentMaterialOf(d),
        kind: 'stopwatch',
      };
      const waters = Math.floor(minutes / d.settings.workMinutes);
      // セット数は水やりの回数と同じにする
      session.sets = waters;
      const grown = growTree(d, waters);
      const next = {
        ...d,
        sessions: [...d.sessions, session],
        stopwatch: INITIAL.stopwatch,
        tree: grown.tree,
        forest: grown.forest,
        lucky: grown.lucky,
        coins: (d.coins ?? 0) + coinsForWaters(waters) + grown.coins,
      };
      celebrateGrowth(d, next, grown.planted);
      vibrate('success');
      setData(next);
      return minutes;
    },

    // ---- 教材 ----
    addMaterial({ name, subjectId, totalPages }) {
      const id = newId();
      update((d) => ({
        materials: [...d.materials, { id, name, subjectId, totalPages: totalPages || 0, page: 0, createdAt: Date.now() }],
      }));
      return id;
    },
    updateMaterial(id, patch) {
      update((d) => ({ materials: d.materials.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
    },
    removeMaterial(id) {
      update((d) => ({
        materials: d.materials.filter((m) => m.id !== id),
        currentMaterialId: d.currentMaterialId === id ? null : d.currentMaterialId,
      }));
    },
    selectMaterial(id) {
      update(() => ({ currentMaterialId: id }));
    },

    // ---- バックアップ ----
    exportData() {
      return JSON.stringify({ app: 'benkyo-no-ki', version: 1, exportedAt: Date.now(), data: dataRef.current });
    },
    // 勉強記録を表計算ソフトで開ける形（CSV）にする
    exportCsv() {
      const d = dataRef.current;
      const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const head = [t('日付', 'Date'), t('終了時刻', 'End time'), t('分', 'Minutes'), t('科目', 'Subject'), t('教材', 'Material'), t('種類', 'Type'), t('メモ', 'Memo')];
      const rows = [...d.sessions]
        .sort((a, b) => a.at - b.at)
        .map((s) => {
          const at = new Date(s.at);
          const time = s.manual ? '' : `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
          const kind = s.manual ? t('手動', 'Manual') : s.kind === 'stopwatch' ? t('ストップウォッチ', 'Stopwatch') : s.kind === 'partial' ? t('途中まで', 'Partial') : t('タイマー', 'Timer');
          return [s.date, time, s.minutes, d.subjects.find((x) => x.id === s.subjectId)?.name ?? '', d.materials.find((m) => m.id === s.materialId)?.name ?? '', kind, s.memo ?? ''].map(q).join(',');
        });
      return [head.map(q).join(','), ...rows].join('\n');
    },
    // 書き出したデータを読み込む。成功したら true
    importData(text) {
      try {
        const parsed = JSON.parse(text);
        const saved = parsed?.data ?? parsed;
        if (!saved || !Array.isArray(saved.sessions)) return false;
        cancelTimerEnd();
        // 読み込んだ記録を、新しい記録としてタイムラインに流し直さない
        sentSessions.current = null;
        // プレミアムはこの端末の購入状況のまま。動いていたタイマーは持ちこさない（古い時刻のまま進んでしまうため）
        setData({ ...mergeSaved(saved), premium: dataRef.current.premium, timer: INITIAL.timer, stopwatch: INITIAL.stopwatch });
        return true;
      } catch {
        return false;
      }
    },

    // ---- 木と森 ----
    plantTree() {
      const d = dataRef.current;
      if (d.tree.water < WATER_TO_COMPLETE) return;
      const next = {
        ...d,
        forest: [...d.forest, { id: newId(), type: d.tree.type, color: d.tree.color, completedAt: Date.now() }],
        // 次も同じ種類。咲く色はまた運しだい（種えらびの画面で変えられる）
        tree: { ...d.tree, water: 0, color: rollColor(d.tree.type, Math.random, d.lucky ? 5 : 1), boosted: !!d.lucky },
        lucky: false,
        coins: (d.coins ?? 0) + COIN.plant,
      };
      const badges = checkNewBadges(d, next);
      setCelebration({
        kind: 'forest',
        badges,
        count: next.forest.length,
        isTree: !isFlower(d.tree.type),
        type: d.tree.type,
        color: d.tree.color,
        newEntry: isNewEntry(d.forest, d.tree.type, d.tree.color),
        newSpecies: isNewSpecies(d.forest, d.tree.type),
      });
      vibrate('success');
      setData(next);
    },
    // 森の木を好きな場所に動かす。pos = { fx, fy }（森の幅・草原の高さに対する割合 0〜1）
    // 森に植えた花に名前をつける
    nameForestTree(id, name) {
      // 名前が変わっていなければ何もしない（森の作り直しや保存をむだにしない）
      update((d) => (d.forest.some((f) => f.id === id && (f.name ?? '') !== name.slice(0, 16)) ? { forest: d.forest.map((f) => (f.id === id ? { ...f, name: name.slice(0, 16) } : f)) } : {}));
    },
    moveForestTree(id, pos) {
      update((d) => ({ forest: d.forest.map((t) => (t.id === id ? { ...t, pos } : t)) }));
    },
    // 育てる種類をえらぶ。咲く色はこのときに決まる（咲くまでのお楽しみ）
    setTreeType(type) {
      update((d) => {
        if (d.tree.type === type && !d.lucky) return {};
        // 植えた直後に種を選び直すときは、さっき使ったおまもりの効果をそのまま使う
        // （選び直しに効くのは1回だけ。何回も選び直してレアをねらうことはできない）
        const boost = d.lucky || d.tree.boosted;
        return { tree: { ...d.tree, type, color: rollColor(type, Math.random, boost ? 5 : 1), boosted: false }, lucky: false };
      });
    },

    // ---- しずくコイン・ショップ・ミッション ----
    // ショップで買う。買えたら true
    buy(id) {
      const d = dataRef.current;
      const item = getShopItem(id);
      if (!item || (d.coins ?? 0) < item.price) return false;
      if (item.kind === 'deco' && d.decorations.includes(id)) return false;
      vibrate('success');
      update((x) => ({
        coins: x.coins - item.price,
        ...(item.kind === 'deco'
          ? { decorations: [...x.decorations, id] }
          : { items: { ...x.items, [id]: (x.items[id] ?? 0) + 1 } }),
      }));
      return true;
    },
    // どうぐを使う
    useItem(id) {
      const d = dataRef.current;
      if (!(d.items[id] > 0)) return false;
      if (id === 'fertilizer') {
        if (d.tree.water >= WATER_TO_COMPLETE) return false;
        const next = { ...d, items: { ...d.items, fertilizer: d.items.fertilizer - 1 }, tree: { ...d.tree, water: d.tree.water + 1 } };
        // お祝いカードは出さない（ショップの画面の下に出て、あとのカードまで出なくなることがある）
        vibrate('success');
        setData(next);
        return true;
      }
      if (id === 'luckySeed') {
        if (d.lucky) return false;
        vibrate('success');
        update((x) => ({ items: { ...x.items, luckySeed: x.items.luckySeed - 1 }, lucky: true }));
        return true;
      }
      return false;
    },
    // ミッション用のしるし（photo / tap / zukan / golden）
    flagDaily(flag) {
      const d = dataRef.current;
      if (dailyOf(d).flags[flag]) return;
      update((x) => {
        const daily = dailyOf(x);
        return { daily: { ...daily, flags: { ...daily.flags, [flag]: true } } };
      });
    },
    claimMission(id, reward) {
      const d = dataRef.current;
      if (dailyOf(d).claimed[id]) return;
      vibrate('success');
      update((x) => {
        const daily = dailyOf(x);
        return { coins: (x.coins ?? 0) + reward, daily: { ...daily, claimed: { ...daily.claimed, [id]: true } } };
      });
    },
    claimLogin() {
      const d = dataRef.current;
      if (dailyOf(d).login) return false;
      vibrate('success');
      update((x) => ({ coins: (x.coins ?? 0) + COIN.login, daily: { ...dailyOf(x), login: true } }));
      return true;
    },
    // 金色のちょうちょをつかまえる（20分に1回）
    catchGolden() {
      const d = dataRef.current;
      if (Date.now() - (d.lastGoldenAt ?? 0) < GOLDEN_INTERVAL) return false;
      vibrate('success');
      update((x) => {
        const daily = dailyOf(x);
        return { coins: (x.coins ?? 0) + COIN.golden, lastGoldenAt: Date.now(), daily: { ...daily, flags: { ...daily.flags, golden: true } } };
      });
      return true;
    },

    // ---- 科目 ----
    selectSubject(id) {
      update((d) => {
        // 教材はその科目のものだけ選べる
        const m = d.materials.find((x) => x.id === d.currentMaterialId);
        return { currentSubjectId: id, currentMaterialId: m?.subjectId === id ? m.id : null };
      });
    },
    addSubject(name) {
      update((d) => ({
        subjects: [
          ...d.subjects,
          { id: newId(), name, color: SUBJECT_COLORS[d.subjects.length % SUBJECT_COLORS.length] },
        ],
      }));
    },
    updateSubject(id, patch) {
      update((d) => ({ subjects: d.subjects.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
    },
    // 科目の並びを1つ上（-1）・下（+1）に動かす
    moveSubject(id, dir) {
      update((d) => {
        const i = d.subjects.findIndex((x) => x.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= d.subjects.length) return {};
        const subjects = [...d.subjects];
        [subjects[i], subjects[j]] = [subjects[j], subjects[i]];
        return { subjects };
      });
    },
    removeSubject(id) {
      update((d) => {
        const subjects = d.subjects.filter((s) => s.id !== id);
        const currentSubjectId = d.currentSubjectId === id ? subjects[0]?.id : d.currentSubjectId;
        return { subjects, currentSubjectId };
      });
    },

    // ---- 記録 ----
    addManualSession(date, minutes, subjectId, extra = {}) {
      const at = new Date(`${date}T12:00:00`).getTime();
      update((d) => ({
        sessions: [...d.sessions, { id: newId(), at, date, minutes, subjectId, manual: true, ...extra }],
      }));
    },
    updateSession(id, patch) {
      update((d) => ({ sessions: d.sessions.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
    },
    removeSession(id) {
      update((d) => ({ sessions: d.sessions.filter((s) => s.id !== id) }));
    },
    setNote(date, text) {
      update((d) => ({ notes: { ...d.notes, [date]: text } }));
    },

    // ---- やることリスト ----
    addTodo(text, repeat = false) {
      update((d) => ({ todos: [...d.todos, { id: newId(), text, done: false, ...(repeat ? { repeat: true } : {}) }], todosDate: d.todosDate ?? dayKeyOf() }));
    },
    editTodo(id, patch) {
      update((d) => ({ todos: d.todos.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
    },
    // 1つ上・下に動かす
    moveTodo(id, dir) {
      update((d) => {
        const i = d.todos.findIndex((x) => x.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= d.todos.length) return {};
        const todos = [...d.todos];
        [todos[i], todos[j]] = [todos[j], todos[i]];
        return { todos };
      });
    },
    toggleTodo(id) {
      vibrate('light');
      update((d) => ({ todos: d.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }));
    },
    removeTodo(id) {
      update((d) => ({ todos: d.todos.filter((t) => t.id !== id) }));
    },
    clearDoneTodos() {
      update((d) => ({ todos: d.todos.filter((t) => !t.done) }));
    },

    // ---- 目標・設定 ----
    setExam(exam) {
      update(() => ({ exam }));
    },
    blockForest(userId) {
      update((d) => ({
        settings: { ...d.settings, blockedForests: [...new Set([...(d.settings.blockedForests ?? []), userId])] },
      }));
    },
    // 通報した投稿・コメントを、自分の画面に出さないようにする（コメントは 'c:ID'）
    hidePost(id) {
      update((d) => ({
        settings: { ...d.settings, hiddenPosts: [...new Set([...(d.settings.hiddenPosts ?? []), id])].slice(-300) },
      }));
    },
    unblockAllForests() {
      update((d) => ({ settings: { ...d.settings, blockedForests: [] } }));
    },
    updateSettings(patch) {
      update((d) => {
        const next = { settings: { ...d.settings, ...patch } };
        // 言語を変えたら、最初から入っている科目（名前を変えていないもの）の名前もその言語にする
        if (patch.language && patch.language !== d.settings.language) {
          const names = { english: ['英語', 'English'], math: ['数学', 'Math'], other: ['その他', 'Other'] };
          const idx = patch.language === 'en' ? 1 : 0;
          next.subjects = d.subjects.map((sub) => (names[sub.id] && names[sub.id].includes(sub.name) ? { ...sub, name: names[sub.id][idx] } : sub));
        }
        return next;
      });
    },
    setPremium(premium) {
      update(() => ({ premium }));
    },
    dismissNewBadges() {
      setNewBadges([]);
    },
    dismissCelebration() {
      setCelebration(null);
      setNewBadges([]);
    },
    setGuideDismissed(guideDismissed) {
      update(() => ({ guideDismissed }));
    },
    resetAll() {
      cancelTimerEnd();
      sentSessions.current = new Map();
      // 買ったプレミアムは消さない
      setData({ ...INITIAL, premium: dataRef.current.premium });
    },
  };

  if (!loaded) return null;

  const value = {
    ...data,
    loaded,
    remaining,
    stopwatchElapsed: stopwatchSeconds(data.stopwatch, now),
    lastBackupAt,
    totalSeconds: timer.status === 'idle' ? durationOf(timer.mode, settings) : (timer.planned ?? durationOf(timer.mode, settings)),
    timerEndedAt,
    breakMessage,
    newBadges,
    celebration,
    ...actions,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}
