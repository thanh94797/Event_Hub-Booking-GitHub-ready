import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Animated, View } from 'react-native';

import { SoftBackground } from '../components/ui/core';
import { Icon } from '../icons/Icon';
import { useApp } from '../store/AppStore';

/** Splash Screen: logo "EventHub" (242x58) ở giữa màn hình trên nền mờ. */
export default function Splash() {
  const app = useApp();
  const a = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: 900, useNativeDriver: true }).start();
  }, [a]);

  useEffect(() => {
    if (!app.ready) return;
    const t = setTimeout(() => {
      if (!app.onboardingSeen) router.replace('/onboarding');
      else if (app.isLoggedIn) router.replace('/(tabs)');
      else router.replace('/sign-in');
    }, 1800);
    return () => clearTimeout(t);
  }, [app.ready, app.onboardingSeen, app.isLoggedIn]);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
      <SoftBackground variant="splash" />
      <Animated.View
        style={{ opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] }}
      >
        <Icon name="logo_splash" width={242} />
      </Animated.View>
    </View>
  );
}
