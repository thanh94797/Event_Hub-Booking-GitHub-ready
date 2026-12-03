import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

/** Ba chấm "đang soạn tin..." nhấp nháy lần lượt. */
export function TypingIndicator() {
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0.3)));

  useEffect(() => {
    const loops = dots.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(v, { toValue: 1, duration: 320, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0.3, duration: 320, useNativeDriver: true }),
          Animated.delay((2 - i) * 160),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots]);

  return (
    <View style={st.wrap}>
      <View style={st.bubble}>
        {dots.map((v, i) => (
          <Animated.View key={i} style={[st.dot, { opacity: v, transform: [{ scale: v }] }]} />
        ))}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, marginBottom: 10, flexDirection: 'row' },
  bubble: { flexDirection: 'row', gap: 5, backgroundColor: '#F2F3F8', borderRadius: 18, borderBottomLeftRadius: 6, paddingHorizontal: 14, paddingVertical: 13 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#9C9EB2' },
});
