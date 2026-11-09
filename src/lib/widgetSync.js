import Constants, { ExecutionEnvironment } from 'expo-constants';
import { getStage } from './treeStages';
import { currentStreak, todayTotals } from './stats';
import { examStatus, weeklyGoalStatus } from './goals';

// ウィジェットは Expo Go では使えないので、読み込めたときだけ使う
let widget = null;
if (Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) {
  try {
    widget = require('../widgets/StudyWidget').default;
  } catch {
    widget = null;
  }
}

function buildProps(data) {
  const stage = getStage(data.tree.water, data.tree.type);
  const exam = examStatus(data.exam, data.sessions);
  return {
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

let lastJson = '';

// アプリのデータが変わったら、ウィジェットに反映する
export function syncWidget(data) {
  if (!widget) return;
  const props = buildProps(data);
  const json = JSON.stringify(props);
  if (json === lastJson) return;
  lastJson = json;

  const entries = [{ date: new Date(), props }];

  // タイマーが終わる時刻に「水やりしよう / 休憩おわり」へ切り替える
  if (props.status === 'running' && props.endAt > Date.now()) {
    entries.push({
      date: new Date(props.endAt),
      props: { ...props, status: props.mode === 'work' ? 'needsWater' : 'idle', mode: 'work', endAt: 0 },
    });
  }

  // 日付が変わったら「今日」を0に戻す
  const midnight = new Date();
  midnight.setHours(24, 0, 0, 0);
  const last = entries[entries.length - 1].props;
  entries.push({ date: midnight, props: { ...last, todaySets: 0 } });

  try {
    widget.updateTimeline(entries.sort((a, b) => a.date - b.date));
  } catch {
    // ウィジェットの更新に失敗してもアプリは動かす
  }
}
