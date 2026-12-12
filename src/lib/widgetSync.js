import Constants, { ExecutionEnvironment } from 'expo-constants';
import { getStage, getTreeType, STAGE_STEPS } from './treeStages';
import { currentStreak, todayTotals } from './stats';
import { examStatus, weeklyGoalStatus } from './goals';
import { WATER_TO_COMPLETE } from './config';
import { getColor, dexSummary } from './collection';
import { forestLevel } from './three/forestWorld';
import { SEASONS, seasonOf, WEATHERS, weatherOf } from './fun';
import { getLang, t } from './i18n';

// ウィジェットは Expo Go では使えないので、読み込めたときだけ使う
let studyWidget = null;
let forestWidget = null;
if (Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) {
  try {
    studyWidget = require('../widgets/StudyWidget').default;
  } catch {
    studyWidget = null;
  }
  try {
    forestWidget = require('../widgets/ForestWidget').default;
  } catch {
    forestWidget = null;
  }
}

// 「勉強」ウィジェット（タイマー・今日・今週）
function buildStudyProps(data) {
  const stage = getStage(data.tree.water, data.tree.type);
  const exam = examStatus(data.exam, data.sessions);
  return {
    premium: !!data.premium,
    lang: getLang(),
    waterMax: WATER_TO_COMPLETE,
    stageEmoji: stage.emoji,
    stageName: stage.name,
    water: data.tree.water,
    todaySets: todayTotals(data.sessions).sets,
    dailyGoal: data.settings.dailyGoal,
    weekSets: weeklyGoalStatus(data.sessions, data.settings).done,
    weeklyGoal: data.settings.weeklyGoal,
    streak: currentStreak(data.sessions),
    forestCount: data.forest.length,
    mode: data.timer.mode,
    status: data.timer.status,
    endAt: data.timer.endAt ?? 0,
    examName: exam && exam.daysLeft >= 0 ? exam.name : '',
    examDaysLeft: exam ? Math.max(0, exam.daysLeft) : 0,
  };
}

// 「わたしの森」ウィジェット。ウィジェットの中では言葉を作れないので、ここで文をぜんぶ作って渡す
function buildForestProps(data) {
  const count = data.forest.length;
  const level = forestLevel(count);
  const stage = getStage(data.tree.water, data.tree.type);
  const plant = getTreeType(data.tree.type);
  const bloomed = data.tree.water >= STAGE_STEPS[4];
  const recent = data.forest
    .slice(-16)
    .map((f) => getTreeType(f.type).emoji)
    .reverse(); // 新しい順
  const dex = dexSummary(data.forest);
  const working = data.timer.status === 'running' && data.timer.mode === 'work';
  const resting = data.timer.status === 'running' && data.timer.mode !== 'work';
  const weather = WEATHERS[weatherOf()];
  const season = SEASONS[seasonOf()];
  const levelProgress = level.next ? (count - level.min) / (level.next.min - level.min) : 1;

  return {
    premium: !!data.premium,
    lockTitle: t('「わたしの森」ウィジェットはプレミアムで使えます', '"My forest" widget is a Premium feature'),
    lockSub: t('タップしてくわしく見る', 'Tap to learn more'),
    title: t('わたしの森', 'My forest'),
    countText: t(`${count}本`, `${count} plants`),
    levelShort: `Lv.${level.level}`,
    levelName: level.name,
    levelProgress,
    nextText: level.next
      ? t(`あと${level.next.min - count}本で「${level.next.name}」`, `${level.next.min - count} more to "${level.next.name}"`)
      : t('最高レベル！虹がかかっています🌈', 'Max level! A rainbow is out 🌈'),
    recentShort: recent.slice(0, 5).join(''),
    recentLong: recent.slice(0, 8).join(''),
    recentTitle: t('最近植えた花や木', 'Recently planted'),
    recentRow1: recent.slice(0, 8).join(''),
    recentRow2: recent.slice(8, 16).join(''),
    plantEmoji: stage.emoji,
    plantLine: t(`${plant.name}の${stage.name}`, `${plant.name} · ${stage.name}`),
    waterLine: bloomed
      ? t(`${getColor(data.tree.type, data.tree.color).name}が咲いた！ 💧${data.tree.water}/${WATER_TO_COMPLETE}`, `${getColor(data.tree.type, data.tree.color).name} bloomed! 💧${data.tree.water}/${WATER_TO_COMPLETE}`)
      : t(`水やり ${data.tree.water}/${WATER_TO_COMPLETE} · 何色が咲くかな？`, `Water ${data.tree.water}/${WATER_TO_COMPLETE} · What color?`),
    water: data.tree.water,
    waterMax: WATER_TO_COMPLETE,
    meText: working
      ? t('📖 わたしはベンチで読書中', '📖 Reading on the bench')
      : resting
        ? t('🚶 わたしは森をお散歩中', '🚶 Taking a walk')
        : t('🌷 花畑でひとやすみ', '🌷 Resting by the flowers'),
    infoLine: `💧${data.coins ?? 0} · ${season.emoji}${season.label} ${weather.label}`,
    dexText: t(`📖 図鑑 ${Math.floor(dex.ratio * 100)}%`, `📖 Book ${Math.floor(dex.ratio * 100)}%`),
    status: data.timer.status,
    endAt: data.timer.endAt ?? 0,
  };
}

const last = { study: '', forest: '' };

function midnight() {
  const m = new Date();
  m.setHours(24, 0, 0, 0);
  return m;
}

function push(widget, key, props, extraEntries) {
  if (!widget) return;
  const json = JSON.stringify(props);
  if (json === last[key]) return;
  last[key] = json;
  const entries = [{ date: new Date(), props }, ...extraEntries(props)];
  try {
    widget.updateTimeline(entries.sort((a, b) => a.date - b.date));
  } catch {
    // ウィジェットの更新に失敗してもアプリは動かす
  }
}

// アプリのデータが変わったら、ウィジェットに反映する
export function syncWidget(data) {
  push(studyWidget, 'study', buildStudyProps(data), (props) => {
    const extra = [];
    // タイマーが終わる時刻に「水やりしよう / 休憩おわり」へ切り替える
    if (props.status === 'running' && props.endAt > Date.now()) {
      extra.push({
        date: new Date(props.endAt),
        props: { ...props, status: props.mode === 'work' ? 'needsWater' : 'idle', mode: 'work', endAt: 0 },
      });
    }
    // 日付が変わったら「今日」を0に戻す
    // （タイマーが日付をまたぐときは、0時はまだ動いている表示のまま、終わったあとの表示も0にする）
    const night = midnight();
    const end = extra[0];
    if (end && end.date > night) {
      end.props = { ...end.props, todaySets: 0 };
      extra.push({ date: night, props: { ...props, todaySets: 0 } });
    } else {
      extra.push({ date: night, props: { ...(end ? end.props : props), todaySets: 0 } });
    }
    return extra;
  });

  push(forestWidget, 'forest', buildForestProps(data), (props) => {
    // タイマーが終わったら「わたし」はひとやすみにもどる
    if (props.status === 'running' && props.endAt > Date.now()) {
      return [
        {
          date: new Date(props.endAt),
          props: { ...props, status: 'idle', endAt: 0, meText: t('🌷 花畑でひとやすみ', '🌷 Resting by the flowers') },
        },
      ];
    }
    return [];
  });
}
