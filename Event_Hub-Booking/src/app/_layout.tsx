import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastHost } from '../components/ui/Toast';
import { I18nProvider } from '../i18n';
import { AppProvider } from '../store/AppStore';
import { ChatProvider } from '../store/ChatStore';
import { fontMap } from '../theme/fonts';
import { FRAME, useIsFramed } from '../utils/layout';

function Frame({ children }: { children: React.ReactNode }) {
  const framed = useIsFramed();
  if (!framed) return <>{children}</>;
  return (
    <View style={st.page}>
      <View style={st.phone}>{children}</View>
    </View>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts(fontMap);
  if (!loaded) return <View style={{ flex: 1, backgroundColor: '#fff' }} />;
  return (
    <SafeAreaProvider>
      <I18nProvider>
      <AppProvider>
      <ChatProvider>
        <Frame>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#fff' }, animation: 'slide_from_right' }}>
            <Stack.Screen name="index" options={{ animation: 'fade' }} />
            <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
            <Stack.Screen name="call/[id]" options={{ animation: 'fade', gestureEnabled: false }} />
          </Stack>
          <ToastHost />
        </Frame>
      </ChatProvider>
      </AppProvider>
      </I18nProvider>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#E9EBF5', alignItems: 'center', justifyContent: 'center' },
  phone: {
    width: FRAME.width,
    height: FRAME.height,
    maxHeight: '100%',
    borderRadius: 40,
    overflow: 'hidden',
    backgroundColor: '#fff',
    boxShadow: '0px 30px 80px rgba(73, 62, 131, 0.25)',
  },
});
