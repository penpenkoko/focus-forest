import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { StudyProvider } from '../state/StudyContext';
import Celebration from '../components/Celebration';
import { colors } from '../lib/theme';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Nunito_700Bold, Nunito_800ExtraBold });

  // 字体の読み込みに失敗しても、標準の字体でアプリは開く
  if (!fontsLoaded && !fontError) return null;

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
        <Stack.Screen name="session/[id]" options={{ presentation: 'modal', title: '記録' }} />
        <Stack.Screen name="materials" options={{ presentation: 'modal', title: '教材' }} />
        <Stack.Screen name="account" options={{ presentation: 'modal', title: 'アカウント' }} />
        <Stack.Screen name="community/index" options={{ title: 'みんな' }} />
        <Stack.Screen name="community/[id]" options={{ title: '森' }} />
        <Stack.Screen name="community/new" options={{ presentation: 'modal', title: '投稿する' }} />
        <Stack.Screen name="community/post/[id]" options={{ title: '投稿' }} />
      </Stack>
      <Celebration />
    </StudyProvider>
  );
}
