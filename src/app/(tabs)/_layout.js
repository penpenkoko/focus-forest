import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, CONTENT_MAX_WIDTH } from '../../lib/theme';

function icon(name) {
  return ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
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
        tabBarActiveTintColor: colors.work,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '700', fontSize: 18, color: colors.text },
        sceneStyle: { backgroundColor: colors.bg, paddingHorizontal: sidePadding },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'タイマー',
          headerShown: false,
          tabBarIcon: icon('timer-outline'),
          // 横向きのタイマーは全画面で見せる（余白はタイマー画面側で調整）
          sceneStyle: { backgroundColor: colors.bg },
          ...(landscape && { tabBarStyle: { display: 'none' } }),
        }}
      />
      <Tabs.Screen name="calendar" options={{ title: 'カレンダー', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="stats" options={{ title: '目標・記録', tabBarIcon: icon('stats-chart-outline') }} />
      <Tabs.Screen name="forest" options={{ title: '森', tabBarIcon: icon('leaf-outline') }} />
      <Tabs.Screen name="settings" options={{ title: '設定', tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
