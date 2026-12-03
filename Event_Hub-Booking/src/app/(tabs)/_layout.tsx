import { Redirect, Tabs, router } from 'expo-router';
import React from 'react';

import { DrawerContainer } from '../../components/layout/Drawer';
import { TabBar } from '../../components/layout/TabBar';
import { useApp } from '../../store/AppStore';

export default function TabsLayout() {
  const app = useApp();
  if (app.ready && !app.isLoggedIn) return <Redirect href="/sign-in" />;
  return (
    <DrawerContainer onProfile={() => router.navigate('/(tabs)/profile')}>
      <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: '#fff' },
          // Mượt khi chuyển tab: dựng sẵn cả 4 tab, đóng băng tab không hiển thị, chuyển tức thì
          lazy: false,
          freezeOnBlur: true,
          animation: 'none',
        }}>
        <Tabs.Screen name="index" options={{ title: 'Explore' }} />
        <Tabs.Screen name="events" options={{ title: 'Events' }} />
        <Tabs.Screen name="map" options={{ title: 'Map' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
    </DrawerContainer>
  );
}
