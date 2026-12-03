import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '../../theme';

/** Toggle "Remember Me" 32.3x19, bo 95, núm trắng 15.2 (Figma: Group 33500). */
export function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      hitSlop={8}
      onPress={() => onChange(!value)}
      style={[st.toggle, !value && { backgroundColor: '#D9D9E3' }]}
    >
      <View style={[st.knob, { left: value ? 15.2 : 1.9 }]} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  toggle: { width: 32.3, height: 19, borderRadius: 95, backgroundColor: colors.primary },
  knob: { position: 'absolute', top: 1.9, width: 15.2, height: 15.2, borderRadius: 7.6, backgroundColor: '#fff' },
});
