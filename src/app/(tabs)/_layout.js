import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, CONTENT_MAX_WIDTH } from '../../lib/theme';

// 選んでいるタブは塗りつぶしのアイコン＋上に小さな印
function icon(name) {
  return ({ color, focused }) => (
    <View style={styles.iconWrap}>
      {focused && <View style={styles.indicator} />}
      <Ionicons name={focused ? name : `${name}-outline`} size={24} color={color} />
    </View>
  );
}

export default function TabLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const landscape = width > height;

  // 横向きのときは、中身を中央の読みやすい幅にまとめる（ノッチにも重ならない）
  const sidePadding = landscape
    ? Math.max(insets.left, insets.right, (width - CONTENT_MAX_WIDTH) / 2)
    : 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.work,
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
          title: 'タイマー',
          tabBarIcon: icon('timer'),
          // 横向きのタイマーは全画面で見せる（余白はタイマー画面側で調整）
          sceneStyle: { backgroundColor: colors.bg },
          ...(landscape && { tabBarStyle: { display: 'none' } }),
        }}
      />
      <Tabs.Screen name="calendar" options={{ title: 'カレンダー', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="stats" options={{ title: '目標・記録', tabBarIcon: icon('stats-chart') }} />
      <Tabs.Screen name="forest" options={{ title: '森', tabBarIcon: icon('leaf') }} />
      <Tabs.Screen name="settings" options={{ title: '設定', tabBarIcon: icon('settings') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.card,
    borderTopWidth: 0,
    paddingTop: 6,
    shadowColor: '#5B4A2E',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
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
