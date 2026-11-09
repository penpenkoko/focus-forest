import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../../lib/theme';

function icon(name) {
  return ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
}

export default function TabLayout() {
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
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'タイマー', headerShown: false, tabBarIcon: icon('timer-outline') }} />
      <Tabs.Screen name="calendar" options={{ title: 'カレンダー', tabBarIcon: icon('calendar-outline') }} />
      <Tabs.Screen name="stats" options={{ title: '目標・記録', tabBarIcon: icon('stats-chart-outline') }} />
      <Tabs.Screen name="forest" options={{ title: '森', tabBarIcon: icon('leaf-outline') }} />
      <Tabs.Screen name="settings" options={{ title: '設定', tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
