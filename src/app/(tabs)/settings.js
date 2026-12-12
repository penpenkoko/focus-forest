import { useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Switch, Text, View } from 'react-native';
import { Alert } from '../../lib/alert';
import { COMMUNITY_READY, unpublishForest } from '../../lib/community';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useStudy } from '../../state/StudyContext';
import { Button, Card, Chip, PremiumTag, Row, ScreenHeader, Stepper } from '../../components/ui';
import { Field, KeyboardAwareScroll } from '../../components/KeyboardAware';
import { colors, SUBJECT_COLORS } from '../../lib/theme';
import SoundSheet from '../../components/SoundSheet';
import EndSoundPicker from '../../components/EndSoundPicker';
import { getFocusSound } from '../../lib/sounds';
import { FREE_SUBJECT_LIMIT, TIME_PRESETS } from '../../lib/config';
import { TREE_TYPES } from '../../lib/treeStages';
import { isUnlocked } from '../../lib/collection';
import AvatarEditor from '../../components/AvatarEditor';
import { LanguageSetting } from '../../components/LanguagePicker';
import { IS_TEST_PURCHASE, restorePurchases } from '../../lib/purchases';
import { t } from '../../lib/i18n';

export default function SettingsScreen() {
  const study = useStudy();
  const { settings, premium, updateSettings } = study;
  const goPremium = () => router.push('/premium');
  const [soundOpen, setSoundOpen] = useState(false);

  const timerBusy = ['running', 'paused', 'needsWater'].includes(study.timer.status);
  const setTime = (patch) => {
    if (timerBusy) {
      Alert.alert(t('タイマーの途中です', 'The timer is running'), t('リセットしてから時間を変えてください', 'Reset the timer before changing times'));
      return;
    }
    updateSettings(patch);
  };

  const restore = async () => {
    try {
      const ok = await restorePurchases();
      if (ok) study.setPremium(true);
      Alert.alert(ok ? t('購入を復元しました', 'Purchase restored') : t('復元できる購入はありませんでした', 'No purchase to restore'));
    } catch (e) {
      Alert.alert(t('復元できませんでした', 'Restore failed'), e.message);
    }
  };

  const confirmReset = () => {
    Alert.alert(t('すべての記録を消しますか？', 'Delete all records?'), t('勉強記録・森・設定がすべて消えます。元に戻せません。\n「みんな」に投稿したものは残ります（「アカウント」の画面から消せます）。', 'All study records, your forest and settings will be deleted. This cannot be undone.\nYour community posts stay (you can delete them from the Account screen).'), [
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      {
        text: t('消す', 'Delete'),
        style: 'destructive',
        onPress: () => {
          // 公開していた森は、中身がなくなるのでサーバーからも消す
          if (COMMUNITY_READY && settings.shareForest) unpublishForest().catch(() => {});
          study.resetAll();
        },
      },
    ]);
  };

  return (
    <KeyboardAwareScroll contentContainerStyle={styles.content}>
      <ScreenHeader title={t('設定', 'Settings')} subtitle={t('目標・タイマー・科目などを変えられます', 'Change goals, timer, subjects and more')} />

      <Card title={t('🌐 言語', '🌐 Language')}>
        <LanguageSetting />
      </Card>
      <Pressable onPress={() => router.push('/account')} style={({ pressed }) => [styles.account, pressed && { opacity: 0.7 }]}>
        <View style={[styles.accountIcon, settings.accountEmail && { backgroundColor: colors.accent }]}>
          <Ionicons name={settings.accountEmail ? 'person' : 'person-outline'} size={22} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.accountTitle}>{settings.accountEmail ? t('ログイン中', 'Signed in') : t('ゲストで利用中', 'Using as a guest')}</Text>
          <Text style={styles.accountSub} numberOfLines={1}>
            {settings.accountEmail || t('ログインすると記録をバックアップできます', 'Sign in to back up your records')}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.faint} />
      </Pressable>
      {!premium && (
        <Pressable onPress={goPremium} style={styles.premiumBanner}>
          <Text style={styles.premiumEmoji}>🌸</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.premiumTitle}>{t('プレミアムにアップグレード', 'Upgrade to Premium')}</Text>
            <Text style={styles.premiumSub} numberOfLines={1}>
              {t('ウィジェット・すべての種・時間設定・科目追加など', 'Widgets, all seeds, custom timer, more subjects')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </Pressable>
      )}

      <Card title={t('🎯 目標', '🎯 Goals')}>
        <Row label={t('1日の目標', 'Daily goal')} right={<Stepper value={settings.dailyGoal} min={1} max={16} unit={t('セット', 'sets')} onChange={(v) => updateSettings({ dailyGoal: v })} />} />
        <Row label={t('1週間の目標', 'Weekly goal')} right={<Stepper value={settings.weeklyGoal} min={1} max={100} unit={t('セット', 'sets')} onChange={(v) => updateSettings({ weeklyGoal: v })} />} />
        <Row
          label={t('試験日・目標日', 'Exam / goal date')}
          sub={study.exam ? `${study.exam.name}（${study.exam.date}）` : t('未設定', 'Not set')}
          onPress={() => router.push('/exam')}
          right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />}
          last
        />
      </Card>

      <Card title={t('⏱️ タイマー', '⏱️ Timer')}>
        <Text style={styles.label}>{t('時間のセット', 'Presets')}</Text>
        <View style={styles.chips}>
          {TIME_PRESETS.map((p) => (
            <Chip
              key={p.label}
              label={t(`${p.label} ${p.workMinutes}分 / ${p.breakMinutes}分`, `${p.label} ${p.workMinutes} / ${p.breakMinutes} min`)}
              color={colors.work}
              selected={settings.workMinutes === p.workMinutes && settings.breakMinutes === p.breakMinutes}
              onPress={() => setTime({ workMinutes: p.workMinutes, breakMinutes: p.breakMinutes })}
            />
          ))}
        </View>
        <View style={styles.premiumHeader}>
          <Text style={styles.label}>{t('自由に設定', 'Custom')}</Text>
          {!premium && <PremiumTag />}
        </View>
        <Row label={t('集中', 'Focus')} right={<Stepper value={settings.workMinutes} min={5} max={120} step={5} unit={t('分', 'min')} locked={!premium} onLockedPress={goPremium} onChange={(v) => setTime({ workMinutes: v })} />} />
        <Row label={t('休憩', 'Break')} right={<Stepper value={settings.breakMinutes} min={1} max={30} unit={t('分', 'min')} locked={!premium} onLockedPress={goPremium} onChange={(v) => setTime({ breakMinutes: v })} />} />
        <Row label={t('長い休憩', 'Long break')} right={<Stepper value={settings.longBreakMinutes} min={5} max={60} step={5} unit={t('分', 'min')} locked={!premium} onLockedPress={goPremium} onChange={(v) => setTime({ longBreakMinutes: v })} />} />
        <Row label={t('長い休憩の間隔', 'Long break every')} right={<Stepper value={settings.setsBeforeLongBreak} min={2} max={8} unit={t('回ごと', 'sets')} locked={!premium} onLockedPress={goPremium} onChange={(v) => updateSettings({ setsBeforeLongBreak: v })} />} />
        <Row
          label={t('休憩後に自動でスタート', 'Auto-start after breaks')}
          sub={t('すぐ次のセットを始めます', 'Starts the next set right away')}
          right={<Switch value={settings.autoStartNext} onValueChange={(v) => updateSettings({ autoStartNext: v })} />}
        />
        <Row
          label={t('集中サウンド', 'Focus sounds')}
          sub={getFocusSound(settings.focusSound).name}
          onPress={() => setSoundOpen(true)}
          right={<Ionicons name="musical-notes-outline" size={18} color={colors.faint} />}
          last
        />
      </Card>

      <Card title={t('🔔 タイマーの音', '🔔 Timer sound')}>
        <EndSoundPicker />
      </Card>
      <SoundSheet visible={soundOpen} onClose={() => setSoundOpen(false)} />

      <SubjectsCard />

      <AvatarEditor />

      <Card
        title={t('🌷 育てる花と木', '🌷 Flowers & trees to grow')}
        right={!premium && <PremiumTag />}
      >
        <View style={styles.trees}>
          {TREE_TYPES.map((t) => {
            const locked = !isUnlocked(t.id, study.forest.length, premium);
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
        <Text style={styles.hint}>{t('いま育てている種類が変わります（成長はそのまま）', 'Changes what you are growing now (growth is kept)')}</Text>
      </Card>

      <Card title={t('🔔 通知と動作', '🔔 Notifications')}>
        <Row label={t('タイマー終了を通知', 'Notify when timer ends')} sub={t('閉じていてもお知らせします', 'Even when the app is closed')} right={<Switch value={settings.notifications} onValueChange={(v) => updateSettings({ notifications: v })} />} />
        <Row label={t('振動', 'Vibration')} right={<Switch value={settings.haptics} onValueChange={(v) => updateSettings({ haptics: v })} />} />
        <Row label={t('タイマー中は画面を消さない', 'Keep screen on during timer')} right={<Switch value={settings.keepAwake} onValueChange={(v) => updateSettings({ keepAwake: v })} />} last />
      </Card>

      <Card title={t('毎日のリマインダー', 'Daily reminder')}>
        <Row
          label={t('勉強の時間をお知らせ', 'Remind me to study')}
          sub={t('毎日決まった時刻に通知します', 'Notifies you at the same time every day')}
          right={<Switch value={settings.reminder} onValueChange={(v) => updateSettings({ reminder: v })} />}
          last={!settings.reminder}
        />
        {settings.reminder && (
          <>
            <Row
              label={t('時', 'h')}
              right={<Stepper value={settings.reminderHour} min={0} max={23} unit={t('時', 'h')} onChange={(v) => updateSettings({ reminderHour: v })} />}
            />
            <Row
              label={t('分', 'min')}
              right={<Stepper value={settings.reminderMinute} min={0} max={45} step={15} unit={t('分', 'min')} onChange={(v) => updateSettings({ reminderMinute: v })} />}
            />
            <Row
              label={t('勉強した日は通知しない', 'Skip days I already studied')}
              sub={t('その日にもう記録があれば、お知らせしません', 'No reminder if you already have a record that day')}
              right={<Switch value={settings.reminderSkipStudied !== false} onValueChange={(v) => updateSettings({ reminderSkipStudied: v })} />}
              last
            />
          </>
        )}
      </Card>

      <BackupCard />

      <Card title={t('⭐ プレミアム', '⭐ Premium')}>
        <Row
          label={premium ? t('プレミアム利用中 🎉', 'Premium active 🎉') : t('プレミアムについて', 'About Premium')}
          onPress={goPremium}
          right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />}
        />
        <Row label={t('購入を復元', 'Restore purchase')} onPress={restore} right={<Ionicons name="refresh" size={18} color={colors.faint} />} last={!IS_TEST_PURCHASE} />
        {IS_TEST_PURCHASE && premium && (
          <Row label={t('[開発用] プレミアムを解除', '[Dev] Turn Premium off')} onPress={() => study.setPremium(false)} last />
        )}
      </Card>

      <Card title={t('🗂️ その他', '🗂️ Other')}>
        <Row
          label={t('教材の管理', 'Manage materials')}
          sub={t('参考書・問題集の登録と進み具合', 'Textbooks, workbooks and progress')}
          onPress={() => router.push('/materials')}
          right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />}
        />
        <Row
          label={t('すべての記録', 'All records')}
          sub={t('科目でしぼりこみ・メモの検索', 'Filter by subject, search memos')}
          onPress={() => router.push('/records')}
          right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />}
        />
        <Row label={t('すべての記録を消す', 'Delete all records')} onPress={confirmReset} right={<Ionicons name="trash-outline" size={18} color={colors.danger} />} last />
      </Card>

      <Card title={t('このアプリについて', 'About')}>
        <Row label={t('利用規約', 'Terms of Use')} onPress={() => router.push('/legal/terms')} right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />} />
        <Row label={t('プライバシーポリシー', 'Privacy Policy')} onPress={() => router.push('/legal/privacy')} right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />} />
        <Row label={t('サポート・お問い合わせ', 'Support')} onPress={() => router.push('/legal/support')} right={<Ionicons name="chevron-forward" size={18} color={colors.faint} />} />
        <Row label={t('バージョン', 'Version')} right={<Text style={{ color: colors.sub }}>{Constants.expoConfig?.version ?? ''}</Text>} last />
      </Card>
    </KeyboardAwareScroll>
  );
}

// Web 版には「共有」がないブラウザもあるので、ファイルとして保存する
function saveFileOnWeb(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// データのバックアップ（機種変更のときなどに使う）
function BackupCard() {
  const { exportData, importData, exportCsv } = useStudy();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);

  const share = async () => {
    try {
      if (Platform.OS === 'web') return saveFileOnWeb('focus-forest-backup.json', exportData(), 'application/json');
      await Share.share({ message: exportData() });
    } catch {
      Alert.alert(t('書き出せませんでした', 'Export failed'));
    }
  };

  const shareCsv = async () => {
    try {
      // 先頭の \ufeff は、Excel で日本語が文字化けしないためのしるし
      if (Platform.OS === 'web') return saveFileOnWeb('focus-forest-records.csv', `\ufeff${exportCsv()}`, 'text/csv');
      await Share.share({ message: exportCsv() });
    } catch {
      Alert.alert(t('書き出せませんでした', 'Export failed'));
    }
  };

  const load = () => {
    Alert.alert(t('データを読み込みますか？', 'Import data?'), t('いまの記録は、読み込んだデータで置きかわります', 'Your current records will be replaced'), [
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      {
        text: t('読み込む', 'Import'),
        style: 'destructive',
        onPress: () => {
          if (importData(text.trim())) {
            setText('');
            setOpen(false);
            Alert.alert(t('読み込みました', 'Imported'));
          } else {
            Alert.alert(t('読み込めませんでした', 'Import failed'), t('書き出したデータをすべてそのまま貼り付けてください', 'Paste the exported data exactly as it is'));
          }
        },
      },
    ]);
  };

  return (
    <Card title={t('バックアップ', 'Backup')}>
      <Row
        label={t('データを書き出す', 'Export data')}
        sub={t('メモやメールに保存できます', 'Save it in Notes or email')}
        onPress={share}
        right={<Ionicons name="share-outline" size={18} color={colors.faint} />}
      />
      <Row
        label={t('記録をCSVで書き出す', 'Export records as CSV')}
        sub={t('Excel・Numbers・スプレッドシートで開けます', 'Open in Excel, Numbers or Sheets')}
        onPress={shareCsv}
        right={<Ionicons name="grid-outline" size={18} color={colors.faint} />}
      />
      <Row
        label={t('データを読み込む', 'Import data')}
        sub={t('書き出したデータを貼り付けて戻します', 'Paste exported data to restore')}
        onPress={() => setOpen((o) => !o)}
        right={<Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.faint} />}
        last={!open}
      />
      {open && (
        <View style={{ gap: 10, marginTop: 10 }}>
          <Field value={text} onChangeText={setText} placeholder={t('ここに貼り付け', 'Paste here')} multiline />
          <Button label={t('読み込む', 'Import')} size="small" onPress={load} disabled={!text.trim()} />
        </View>
      )}
    </Card>
  );
}

function SubjectsCard() {
  const { subjects, premium, addSubject, removeSubject, updateSubject, moveSubject } = useStudy();
  const [name, setName] = useState('');
  // 名前・色を変えている科目
  const [editing, setEditing] = useState(null);
  const [editName, setEditName] = useState('');
  const startEdit = (s) => {
    if (editing === s.id) return setEditing(null);
    setEditing(s.id);
    setEditName(s.name);
  };
  const saveName = (s) => {
    const n = editName.trim();
    if (n && n !== s.name) updateSubject(s.id, { name: n.slice(0, 20) });
  };
  const atLimit = !premium && subjects.length >= FREE_SUBJECT_LIMIT;

  const add = () => {
    const n = name.trim();
    if (!n) return;
    if (atLimit) return router.push('/premium');
    addSubject(n);
    setName('');
  };

  const remove = (s) => {
    if (subjects.length <= 1) return Alert.alert(t('科目は1つ以上必要です', 'You need at least one subject'));
    Alert.alert(t(`「${s.name}」を削除しますか？`, `Delete "${s.name}"?`), t('これまでの記録は残ります', 'Your past records will be kept'), [
      { text: t('キャンセル', 'Cancel'), style: 'cancel' },
      { text: t('削除', 'Delete'), style: 'destructive', onPress: () => removeSubject(s.id) },
    ]);
  };

  return (
    <Card title={t('📚 科目', '📚 Subjects')} right={!premium && <Text style={styles.limit}>{t(`無料は${FREE_SUBJECT_LIMIT}つまで`, `Free: up to ${FREE_SUBJECT_LIMIT}`)}</Text>}>
      {subjects.map((s, i) => (
        <View key={s.id}>
          <View style={styles.subjectRow}>
            <View style={[styles.swatch, { backgroundColor: s.color }]} />
            <Pressable onPress={() => startEdit(s)} style={{ flex: 1 }} hitSlop={4}>
              <Text style={styles.subjectName} numberOfLines={1}>
                {s.name}
              </Text>
            </Pressable>
            <Pressable onPress={() => moveSubject(s.id, -1)} hitSlop={6} disabled={i === 0} style={i === 0 && { opacity: 0.25 }}>
              <Ionicons name="chevron-up" size={20} color={colors.sub} />
            </Pressable>
            <Pressable onPress={() => moveSubject(s.id, 1)} hitSlop={6} disabled={i === subjects.length - 1} style={i === subjects.length - 1 && { opacity: 0.25 }}>
              <Ionicons name="chevron-down" size={20} color={colors.sub} />
            </Pressable>
            <Pressable onPress={() => startEdit(s)} hitSlop={6}>
              <Ionicons name={editing === s.id ? 'checkmark-circle' : 'create-outline'} size={21} color={editing === s.id ? colors.accent : colors.sub} />
            </Pressable>
            <Pressable onPress={() => remove(s)} hitSlop={8}>
              <Ionicons name="close-circle" size={22} color={colors.faint} />
            </Pressable>
          </View>
          {editing === s.id && (
            <View style={styles.editBox}>
              <Field
                value={editName}
                onChangeText={setEditName}
                onBlur={() => saveName(s)}
                onSubmitEditing={() => {
                  saveName(s);
                  setEditing(null);
                }}
                placeholder={t('科目の名前', 'Subject name')}
                returnKeyType="done"
              />
              <View style={styles.colorRow}>
                {SUBJECT_COLORS.map((c) => (
                  <Pressable key={c} onPress={() => updateSubject(s.id, { color: c })} hitSlop={4}>
                    <View style={[styles.colorDot, { backgroundColor: c }, s.color === c && styles.colorDotOn]}>
                      {s.color === c && <Ionicons name="checkmark" size={14} color="#fff" />}
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>
      ))}
      <Text style={styles.hint}>{t('名前をタップすると、名前と色を変えられます', 'Tap a name to change its name and color')}</Text>
      <View style={styles.addRow}>
        <Field
          value={name}
          onChangeText={setName}
          onSubmitEditing={add}
          placeholder={atLimit ? t('プレミアムで追加できます', 'Add more with Premium') : t('科目を追加（例：理科）', 'Add a subject (e.g. Science)')}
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
    fontSize: 16,
    color: colors.text,
  },
  editBox: {
    gap: 10,
    paddingLeft: 24,
    paddingBottom: 10,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotOn: {
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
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
