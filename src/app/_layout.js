import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_800ExtraBold } from '@expo-google-fonts/nunito/800ExtraBold';
import { StudyProvider, useStudy } from '../state/StudyContext';
import { LanguageGate } from '../components/LanguagePicker';
import { t } from '../lib/i18n';
import Celebration from '../components/Celebration';
import SoundController from '../components/SoundController';
import AlertHost from '../components/AlertHost';
import { colors } from '../lib/theme';

// 画面の一覧。言語が変わったら、見出しも変える
function AppStack() {
  useStudy();
  return (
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
      <Stack.Screen name="premium" options={{ presentation: 'modal', title: t('プレミアム', 'Premium') }} />
      <Stack.Screen name="exam" options={{ presentation: 'modal', title: t('試験日・目標日', 'Exam / goal date') }} />
      <Stack.Screen name="day/[date]" options={{ presentation: 'modal', title: '' }} />
      <Stack.Screen name="records" options={{ title: t('すべての記録', 'All records') }} />
      <Stack.Screen name="session/[id]" options={{ presentation: 'modal', title: t('記録', 'Record') }} />
      <Stack.Screen name="seeds" options={{ presentation: 'modal', title: t('種をえらぶ', 'Choose a seed') }} />
      <Stack.Screen name="zukan" options={{ title: t('図鑑', 'Plant book') }} />
      <Stack.Screen name="shop" options={{ presentation: 'modal', title: t('ショップ', 'Shop') }} />
      <Stack.Screen name="missions" options={{ presentation: 'modal', title: t('ミッション', 'Missions') }} />
      <Stack.Screen name="materials" options={{ presentation: 'modal', title: t('教材', 'Materials') }} />
      <Stack.Screen name="account" options={{ presentation: 'modal', title: t('アカウント', 'Account') }} />
      <Stack.Screen name="legal/[doc]" options={{ title: '' }} />
      <Stack.Screen name="community/index" options={{ title: t('みんな', 'Community') }} />
      <Stack.Screen name="community/[id]" options={{ title: t('森', 'Forest') }} />
      <Stack.Screen name="community/new" options={{ presentation: 'modal', title: t('投稿する', 'New post') }} />
      <Stack.Screen name="community/post/[id]" options={{ title: t('投稿', 'Post') }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Nunito_700Bold, Nunito_800ExtraBold });

  // 字体の読み込みに失敗しても、標準の字体でアプリは開く
  if (!fontsLoaded && !fontError) return null;

  return (
    <StudyProvider>
      <StatusBar style="dark" />
      <AppStack />
      <Celebration />
      <SoundController />
      <LanguageGate />
      <AlertHost />
    </StudyProvider>
  );
}
