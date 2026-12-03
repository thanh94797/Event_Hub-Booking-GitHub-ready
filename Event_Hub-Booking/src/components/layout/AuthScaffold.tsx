import React from 'react';
import { Animated, ScrollView, StyleProp, View, ViewStyle } from 'react-native';

import { useInsets } from '../../utils/layout';
import { SoftBackground } from '../ui/core';
import { useKeyboardHeight } from '../../utils/keyboard';

/** Khung chung cho các màn xác thực: nền mờ + cuộn khi bàn phím mở. */
export function AuthScaffold({ children, style, blobs = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; blobs?: boolean }) {
  const insets = useInsets();
  const keyboard = useKeyboardHeight();
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      {blobs && <SoftBackground />}
      <Animated.View style={{ flex: 1, paddingBottom: keyboard.height }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[{ paddingBottom: insets.bottom + 24 }, style]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </Animated.View>
    </View>
  );
}
