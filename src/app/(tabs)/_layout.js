import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, CONTENT_MAX_WIDTH } from '../../lib/theme';
import { useStudy } from '../../state/StudyContext';
import { t } from '../../lib/i18n';

// 選んでいるタブは塗りつぶしのアイコン＋上に小さな印
function icon(name) {
  const TabIcon = ({ color, focused }) => (
    <View style={styles.iconWrap}>
      <Ionicons name={focused ? name : `${name}-outline`} size={24} color={color} />
    </View>
  );
  return TabIcon;
}

export default function TabLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  useStudy(); // 言語が変わったら、タブの名前も変える
  const landscape = width > height;

  // 横向きのときは、中身を中央の読みやすい幅にまとめる（ノッチにも重ならない）
  const sidePadding = landscape
    ? Math.max(insets.left, insets.right, (width - CONTENT_MAX_WIDTH) / 2)
    : 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // 白いシンプルなタブバー。選んでいるタブだけ緑
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.faint,
        // 高さを決めておかないと、上の余白のぶん文字が下に押し出されて見えなくなる
        tabBarStyle: [styles.tabBar, { height: 60 + insets.bottom }],
        tabBarLabelStyle: styles.tabLabel,
        sceneStyle: { backgroundColor: colors.bg, paddingHorizontal: sidePadding },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('タイマー', 'Timer'),
          tabBarIcon: icon('timer'),
          // 横向きのタイマーは全画面で見せる（余白はタイマー画面側で調整）
          sceneStyle: { backgroundColor: colors.bg },
          ...(landscape && { tabBarStyle: { display: 'none' } }),
        }}
      />
      <Tabs.Screen name="calendar" options={{ title: t('カレンダー', 'Calendar'), tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="stats" options={{ title: t('記録', 'Goals'), tabBarIcon: icon('stats-chart') }} />
      <Tabs.Screen name="forest" options={{ title: t('森', 'Forest'), tabBarIcon: icon('leaf') }} />
      <Tabs.Screen name="everyone" options={{ title: t('みんな', 'Social'), tabBarIcon: icon('people') }} />
      <Tabs.Screen name="settings" options={{ title: t('設定', 'Settings'), tabBarIcon: icon('settings') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingTop: 6,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  iconWrap: {
    alignItems: 'center',
  },
  indicator: {
    position: 'absolute',
    top: -9,
    width: 18,
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.work,
  },
});
