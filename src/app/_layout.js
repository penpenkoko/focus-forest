import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StudyProvider } from '../state/StudyContext';
import { colors } from '../lib/theme';

export default function RootLayout() {
  return (
    <StudyProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="premium" options={{ presentation: 'modal', title: 'プレミアム' }} />
        <Stack.Screen name="exam" options={{ presentation: 'modal', title: '試験日・目標日' }} />
        <Stack.Screen name="day/[date]" options={{ presentation: 'modal', title: '' }} />
      </Stack>
    </StudyProvider>
  );
}
