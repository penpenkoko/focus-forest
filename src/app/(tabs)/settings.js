import { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, Switch, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useStudy } from '../../state/StudyContext';
import { Button, Card, Chip, PremiumTag, Row, ScreenHeader, Stepper } from '../../components/ui';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors } from '../../lib/theme';
import { FREE_SUBJECT_LIMIT, TIME_PRESETS } from '../../lib/config';
import { TREE_TYPES } from '../../lib/treeStages';
import { IS_TEST_PURCHASE, restorePurchases } from '../../lib/purchases';

export default function SettingsScreen() {
  const study = useStudy();
  const { settings, premium, updateSettings } = study;
  const goPremium = () => router.push('/premium');

  const timerBusy = study.timer.status === 'running' || study.timer.status === 'paused';
  const setTime = (patch) => {
    if (timerBusy) {
      Alert.alert('タイマーの途中です', 'リセットしてから時間を変えてください');
      return;
    }
    updateSettings(patch);
  };

  const restore = async () => {
    try {
      const ok = await restorePurchases();
      if (ok) study.setPremium(true);
      Alert.alert(ok ? '購入を復元しました' : '復元できる購入はありませんでした');
    } catch (e) {
      Alert.alert('復元できませんでした', e.message);
    }
  };

  const confirmReset = () => {
    Alert.alert('すべての記録を消しますか？', '勉強記録・森・設定がすべて消えます。元に戻せません。', [
      { text: 'キャンセル', style: 'cancel' },
      { text: '消す', style: 'destructive', onPress: study.resetAll },
    ]);
  };

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <ScreenHeader title="設定" subtitle="目標・タイマー・科目などを変えられます" />
      <Pressable onPress={() => router.push('/account')} style={({ pressed }) => [styles.account, pressed && { opacity: 0.7 }]}>
        <View style={[styles.accountIcon, settings.accountEmail && { backgroundColor: colors.accent }]}>
          <Ionicons name={settings.accountEmail ? 'person' : 'person-outline'} size={22} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.accountTitle}>{settings.accountEmail ? 'ログイン中' : 'ゲストで利用中'}</Text>
          <Text style={styles.accountSub} numberOfLines={1}>
            {settings.accountEmail || 'ログインすると記録をバックアップできます'}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.faint} />
      </Pressable>
      {!premium && (
        <Pressable onPress={goPremium} style={styles.premiumBanner}>
          <Text style={styles.premiumEmoji}>🌸</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.premiumTitle}>プレミアムにアップグレード</Text>
            <Text style={styles.premiumSub} numberOfLines={1}>
              木の種類・時間設定・科目追加など
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </Pressable>
      )}

      <Card title="🎯 目標">
        <Row label="1日の目標" right={<Stepper value={settings.dailyGoal} min={1} max={16} unit="セット" onChange={(v) => updateSettings({ dailyGoal: v })} />} />
        <Row label="1週間の目標" right={<Stepper value={settings.weeklyGoal} min={1} max={100} unit="セット" onChange={(v) => updateSettings({ weeklyGoal: v })} />} />
        <Row
          label="試験日・目標日"
          sub={study.exam ? `${study.exam.name}（${study.exam.date}）` : '未設定'}
          onPress={() => router.push('/exam')}
          right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />}
          last
        />
      </Card>

      <Card title="⏱️ タイマー">
        <Text style={styles.label}>時間のセット</Text>
        <View style={styles.chips}>
          {TIME_PRESETS.map((p) => (
            <Chip
              key={p.label}
              label={`${p.label} ${p.workMinutes}分 / ${p.breakMinutes}分`}
              color={colors.work}
              selected={settings.workMinutes === p.workMinutes && settings.breakMinutes === p.breakMinutes}
              onPress={() => setTime({ workMinutes: p.workMinutes, breakMinutes: p.breakMinutes })}
            />
          ))}
        </View>
        <View style={styles.premiumHeader}>
          <Text style={styles.label}>自由に設定</Text>
          {!premium && <PremiumTag />}
        </View>
        <Row label="集中" right={<Stepper value={settings.workMinutes} min={5} max={120} step={5} unit="分" locked={!premium} onLockedPress={goPremium} onChange={(v) => setTime({ workMinutes: v })} />} />
        <Row label="休憩" right={<Stepper value={settings.breakMinutes} min={1} max={30} unit="分" locked={!premium} onLockedPress={goPremium} onChange={(v) => setTime({ breakMinutes: v })} />} />
        <Row label="長い休憩" right={<Stepper value={settings.longBreakMinutes} min={5} max={60} step={5} unit="分" locked={!premium} onLockedPress={goPremium} onChange={(v) => setTime({ longBreakMinutes: v })} />} />
        <Row label="長い休憩の間隔" right={<Stepper value={settings.setsBeforeLongBreak} min={2} max={8} unit="回ごと" locked={!premium} onLockedPress={goPremium} onChange={(v) => updateSettings({ setsBeforeLongBreak: v })} />} />
        <Row
          label="休憩後に自動でスタート"
          sub="すぐ次のセットを始めます"
          right={<Switch value={settings.autoStartNext} onValueChange={(v) => updateSettings({ autoStartNext: v })} />}
          last
        />
      </Card>

      <SubjectsCard />

      <Card
        title="🌳 育てる木"
        right={!premium && <PremiumTag />}
      >
        <View style={styles.trees}>
          {TREE_TYPES.map((t) => {
            const locked = t.premium && !premium;
            const selected = study.tree.type === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => (locked ? goPremium() : study.setTreeType(t.id))}
                style={[styles.treeOption, selected && styles.treeSelected]}
              >
                <Text style={[styles.treeEmoji, locked && { opacity: 0.35 }]}>{t.emoji}</Text>
                <Text style={styles.treeName}>{t.name}</Text>
                {locked && <Ionicons name="lock-closed" size={12} color={colors.premium} style={styles.treeLock} />}
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.hint}>いま育てている木の種類が変わります（成長はそのまま）</Text>
      </Card>

      <Card title="🔔 通知と動作">
        <Row label="タイマー終了を通知" sub="閉じていてもお知らせします" right={<Switch value={settings.notifications} onValueChange={(v) => updateSettings({ notifications: v })} />} />
        <Row label="振動" right={<Switch value={settings.haptics} onValueChange={(v) => updateSettings({ haptics: v })} />} />
        <Row label="タイマー中は画面を消さない" right={<Switch value={settings.keepAwake} onValueChange={(v) => updateSettings({ keepAwake: v })} />} last />
      </Card>

      <Card title="毎日のリマインダー">
        <Row
          label="勉強の時間をお知らせ"
          sub="毎日決まった時刻に通知します"
          right={<Switch value={settings.reminder} onValueChange={(v) => updateSettings({ reminder: v })} />}
          last={!settings.reminder}
        />
        {settings.reminder && (
          <>
            <Row
              label="時"
              right={<Stepper value={settings.reminderHour} min={0} max={23} unit="時" onChange={(v) => updateSettings({ reminderHour: v })} />}
            />
            <Row
              label="分"
              right={<Stepper value={settings.reminderMinute} min={0} max={45} step={15} unit="分" onChange={(v) => updateSettings({ reminderMinute: v })} />}
              last
            />
          </>
        )}
      </Card>

      <BackupCard />

      <Card title="⭐ プレミアム">
        <Row
          label={premium ? 'プレミアム利用中 🎉' : 'プレミアムについて'}
          onPress={goPremium}
          right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />}
        />
        <Row label="購入を復元" onPress={restore} right={<Ionicons name="refresh" size={18} color={colors.faint} />} last={!IS_TEST_PURCHASE} />
        {IS_TEST_PURCHASE && premium && (
          <Row label="[開発用] プレミアムを解除" onPress={() => study.setPremium(false)} last />
        )}
      </Card>

      <Card title="🗂️ その他">
        <Row
          label="教材の管理"
          sub="参考書・問題集の登録と進み具合"
          onPress={() => router.push('/materials')}
          right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />}
        />
        <Row label="すべての記録を消す" onPress={confirmReset} right={<Ionicons name="trash-outline" size={18} color={colors.danger} />} last />
      </Card>
    </KeyboardAwareScroll>
  );
}

// データのバックアップ（機種変更のときなどに使う）
function BackupCard() {
  const { exportData, importData } = useStudy();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);

  const share = async () => {
    try {
      await Share.share({ message: exportData() });
    } catch {
      Alert.alert('書き出せませんでした');
    }
  };

  const load = () => {
    Alert.alert('データを読み込みますか？', 'いまの記録は、読み込んだデータで置きかわります', [
      { text: 'キャンセル', style: 'cancel' },
      {
        text: '読み込む',
        style: 'destructive',
        onPress: () => {
          if (importData(text.trim())) {
            setText('');
            setOpen(false);
            Alert.alert('読み込みました');
          } else {
            Alert.alert('読み込めませんでした', '書き出したデータをすべてそのまま貼り付けてください');
          }
        },
      },
    ]);
  };

  return (
    <Card title="バックアップ">
      <Row
        label="データを書き出す"
        sub="メモやメールに保存できます"
        onPress={share}
        right={<Ionicons name="share-outline" size={18} color={colors.faint} />}
      />
      <Row
        label="データを読み込む"
        sub="書き出したデータを貼り付けて戻します"
        onPress={() => setOpen((o) => !o)}
        right={<Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.faint} />}
        last={!open}
      />
      {open && (
        <View style={{ gap: 10, marginTop: 10 }}>
          <Field value={text} onChangeText={setText} placeholder="ここに貼り付け" multiline />
          <Button label="読み込む" size="small" onPress={load} disabled={!text.trim()} />
        </View>
      )}
    </Card>
  );
}

function SubjectsCard() {
  const { subjects, premium, addSubject, removeSubject } = useStudy();
  const [name, setName] = useState('');
  const atLimit = !premium && subjects.length >= FREE_SUBJECT_LIMIT;

  const add = () => {
    const n = name.trim();
    if (!n) return;
    if (atLimit) return router.push('/premium');
    addSubject(n);
    setName('');
  };

  const remove = (s) => {
    if (subjects.length <= 1) return Alert.alert('科目は1つ以上必要です');
    Alert.alert(`「${s.name}」を削除しますか？`, 'これまでの記録は残ります', [
      { text: 'キャンセル', style: 'cancel' },
      { text: '削除', style: 'destructive', onPress: () => removeSubject(s.id) },
    ]);
  };

  return (
    <Card title="📚 科目" right={!premium && <Text style={styles.limit}>無料は{FREE_SUBJECT_LIMIT}つまで</Text>}>
      {subjects.map((s) => (
        <View key={s.id} style={styles.subjectRow}>
          <View style={[styles.swatch, { backgroundColor: s.color }]} />
          <Text style={styles.subjectName} numberOfLines={1}>
            {s.name}
          </Text>
          <Pressable onPress={() => remove(s)} hitSlop={8}>
            <Ionicons name="close-circle" size={22} color={colors.faint} />
          </Pressable>
        </View>
      ))}
      <View style={styles.addRow}>
        <Field
          value={name}
          onChangeText={setName}
          onSubmitEditing={add}
          placeholder={atLimit ? 'プレミアムで追加できます' : '科目を追加（例：理科）'}
          style={styles.input}
          returnKeyType="done"
        />
        <Pressable onPress={atLimit ? () => router.push('/premium') : add} style={[styles.addBtn, atLimit && { backgroundColor: colors.premium }]}>
          <Ionicons name={atLimit ? 'lock-closed' : 'add'} size={20} color="#fff" />
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  accountIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.faint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  accountSub: {
    fontSize: 13,
    color: colors.sub,
    marginTop: 2,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  premiumBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.premium,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  premiumEmoji: {
    fontSize: 32,
  },
  premiumTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  premiumSub: {
    color: '#FFF6DD',
    fontSize: 12,
    marginTop: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.sub,
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  premiumHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trees: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  treeOption: {
    width: '30%',
    flexGrow: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.border,
  },
  treeSelected: {
    borderColor: colors.break,
    backgroundColor: '#EEF7E9',
  },
  treeEmoji: {
    fontSize: 32,
  },
  treeName: {
    fontSize: 12,
    color: colors.text,
    marginTop: 4,
  },
  treeLock: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  hint: {
    fontSize: 12,
    color: colors.sub,
    marginTop: 10,
  },
  limit: {
    fontSize: 12,
    color: colors.sub,
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  subjectName: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  input: {
    flex: 1,
  },
  addBtn: {
    width: 44,
    borderRadius: 12,
    backgroundColor: colors.break,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
