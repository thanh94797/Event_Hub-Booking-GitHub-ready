import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { colors, type } from '../../theme';
import { T } from './core';

type Msg = { text: string; error?: boolean; id: number };
let push: ((m: Msg) => void) | null = null;

/** Hiển thị thông báo ngắn ở cuối màn hình (thay cho SnackBar). */
export function toast(text: string, error = false) {
  push?.({ text, error, id: Date.now() });
}

export function ToastHost() {
  const [msg, setMsg] = useState<Msg | null>(null);
  const anim = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    push = (m) => setMsg(m);
    return () => {
      push = null;
    };
  }, []);

  useEffect(() => {
    if (!msg) return;
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    const t = setTimeout(
      () => Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setMsg(null)),
      2600,
    );
    return () => clearTimeout(t);
  }, [msg, anim]);

  if (!msg) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        st.toast,
        msg.error && { backgroundColor: colors.red },
        { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] },
      ]}
    >
      <T style={[type.body3, { color: '#fff' }]}>{msg.text}</T>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 110,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.title,
  },
});
