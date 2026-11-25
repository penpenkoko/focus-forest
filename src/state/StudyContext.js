import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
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
import { getStage } from '../lib/treeStages';

// アプリ全体のデータ。この形のまま端末に保存される
const INITIAL = {
  settings: DEFAULT_SETTINGS,
  premium: false,
  timer: { mode: 'work', status: 'idle', endAt: null, pausedRemaining: null, cycle: 0 },
  tree: { water: 0, type: 'oak' },
  forest: [], // 育てきった木 [{ id, type, completedAt }]
  sessions: [], // 勉強記録 [{ id, at, date, minutes, subjectId, materialId?, memo?, kind?: 'stopwatch', manual? }]
  materials: [], // 教材 [{ id, name, subjectId, totalPages, page, createdAt, done? }]
  currentMaterialId: null,
  // ストップウォッチ（ポモドーロではなく、好きな長さで測る）
  stopwatch: { status: 'idle', startedAt: null, elapsed: 0 }, // elapsed: 一時停止までにたまった秒数
  subjects: DEFAULT_SUBJECTS,
  currentSubjectId: DEFAULT_SUBJECTS[0].id,
  todos: [], // 今日やること [{ id, text, done }]
  notes: {}, // 日ごとのメモ { 'YYYY-MM-DD': 'テキスト' }
  exam: null, // 試験・目標日 { name, date, targetHours, startDate }
  guideDismissed: false, // 「使い方」を閉じたか
};

function mergeSaved(saved) {
  return {
    ...INITIAL,
    ...saved,
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    timer: { ...INITIAL.timer, ...saved.timer },
    tree: { ...INITIAL.tree, ...saved.tree },
    stopwatch: { ...INITIAL.stopwatch, ...saved.stopwatch },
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

// ストップウォッチの経過秒数
export function stopwatchSeconds(sw, now = Date.now()) {
  return sw.status === 'running' ? sw.elapsed + Math.floor((now - sw.startedAt) / 1000) : sw.elapsed;
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const StudyContext = createContext(null);

export function useStudy() {
  return useContext(StudyContext);
}

export function StudyProvider({ children }) {
  const [data, setData] = useState(INITIAL);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [newBadges, setNewBadges] = useState([]);
  // お祝いカード { kind: 'stage' | 'forest' | 'badge', stage?, badges: [] }
  const [celebration, setCelebration] = useState(null);
  const [breakMessage, setBreakMessage] = useState(randomBreakMessage);

  // ボタンの処理の中で、いつも最新のデータを読めるようにする
  const dataRef = useRef(data);
  dataRef.current = data;

  const { timer, settings } = data;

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
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [timer.status, data.stopwatch.status]);

  // アプリに戻ってきたらすぐ時計を合わせる
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(Date.now());
    });
    return () => sub.remove();
  }, []);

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
  useEffect(() => {
    if (!loaded) return;
    if (settings.reminder) scheduleDailyReminder(settings.reminderHour, settings.reminderMinute);
    else cancelDailyReminder();
  }, [loaded, settings.reminder, settings.reminderHour, settings.reminderMinute]);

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
    vibrate('success');
    if (timer.mode === 'work') {
      setTimer({ status: 'needsWater', endAt: null, pausedRemaining: 0 });
    } else if (settings.autoStartNext) {
      const endAt = Date.now() + durationOf('work', settings) * 1000;
      notifyAt(endAt, 'work');
      setTimer({ mode: 'work', status: 'running', endAt, pausedRemaining: null });
    } else {
      setTimer({ mode: 'work', status: 'idle', endAt: null, pausedRemaining: null });
    }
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

  const actions = {
    // ---- タイマー ----
    start() {
      const d = dataRef.current;
      const endAt = Date.now() + remaining * 1000;
      notifyAt(endAt, d.timer.mode);
      vibrate('light');
      setTimer({ status: 'running', endAt, pausedRemaining: null });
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
    // 1セット終わったら水やり → 記録して、そのまま休憩を始める
    water() {
      const d = dataRef.current;
      const session = {
        id: newId(),
        at: Date.now(),
        date: dayKey(),
        minutes: d.settings.workMinutes,
        subjectId: d.currentSubjectId,
        materialId: currentMaterialOf(d),
      };
      const cycle = d.timer.cycle + 1;
      const mode = cycle % d.settings.setsBeforeLongBreak === 0 ? 'longBreak' : 'break';
      const endAt = Date.now() + durationOf(mode, d.settings) * 1000;
      const next = {
        ...d,
        sessions: [...d.sessions, session],
        tree: { ...d.tree, water: Math.min(WATER_TO_COMPLETE, d.tree.water + 1) },
        timer: { mode, status: 'running', endAt, pausedRemaining: null, cycle },
      };
      const badges = checkNewBadges(d, next);
      const before = getStage(d.tree.water, d.tree.type);
      const after = getStage(next.tree.water, next.tree.type);
      if (before.name !== after.name) {
        setCelebration({ kind: 'stage', stage: after, water: next.tree.water, type: next.tree.type, badges });
      }
      else if (badges.length) setCelebration({ kind: 'badge', badges });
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
      const next = {
        ...d,
        sessions: [...d.sessions, session],
        stopwatch: INITIAL.stopwatch,
        tree: { ...d.tree, water: Math.min(WATER_TO_COMPLETE, d.tree.water + waters) },
      };
      const badges = checkNewBadges(d, next);
      const before = getStage(d.tree.water, d.tree.type);
      const after = getStage(next.tree.water, next.tree.type);
      if (before.name !== after.name) {
        setCelebration({ kind: 'stage', stage: after, water: next.tree.water, type: next.tree.type, badges });
      } else if (badges.length) setCelebration({ kind: 'badge', badges });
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
    // 書き出したデータを読み込む。成功したら true
    importData(text) {
      try {
        const parsed = JSON.parse(text);
        const saved = parsed?.data ?? parsed;
        if (!saved || !Array.isArray(saved.sessions)) return false;
        cancelTimerEnd();
        setData(mergeSaved(saved));
        return true;
      } catch {
        return false;
      }
    },

    // ---- 木と森 ----
    plantTree() {
      const d = dataRef.current;
      const next = {
        ...d,
        forest: [...d.forest, { id: newId(), type: d.tree.type, completedAt: Date.now() }],
        tree: { ...d.tree, water: 0 },
      };
      const badges = checkNewBadges(d, next);
      setCelebration({ kind: 'forest', badges, count: next.forest.length });
      vibrate('success');
      setData(next);
    },
    // 森の木を好きな場所に動かす。pos = { fx, fy }（森の幅・草原の高さに対する割合 0〜1）
    moveForestTree(id, pos) {
      update((d) => ({ forest: d.forest.map((t) => (t.id === id ? { ...t, pos } : t)) }));
    },
    setTreeType(type) {
      update((d) => ({ tree: { ...d.tree, type } }));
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
    addTodo(text) {
      update((d) => ({ todos: [...d.todos, { id: newId(), text, done: false }] }));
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
    unblockAllForests() {
      update((d) => ({ settings: { ...d.settings, blockedForests: [] } }));
    },
    updateSettings(patch) {
      update((d) => ({ settings: { ...d.settings, ...patch } }));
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
      setData(INITIAL);
    },
  };

  if (!loaded) return null;

  const value = {
    ...data,
    remaining,
    stopwatchElapsed: stopwatchSeconds(data.stopwatch, now),
    lastBackupAt,
    totalSeconds: durationOf(timer.mode, settings),
    breakMessage,
    newBadges,
    celebration,
    ...actions,
  };

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}
