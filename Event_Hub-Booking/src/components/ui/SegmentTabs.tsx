import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, type } from '../../theme';
import { T } from './core';

/** Công tắc 2 tab dạng viên thuốc 295x45 (Empty Events: UPCOMING / PAST EVENTS). */
export function SegmentTabs({ tabs, value, onChange }: { tabs: string[]; value: number; onChange: (i: number) => void }) {
  return (
    <View style={st.wrap}>
      {tabs.map((t, i) => {
        const on = value === i;
        return (
          <Pressable key={t} onPress={() => onChange(i)} style={[st.tab, on && st.on]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <T style={[type.body2, { textTransform: 'uppercase', color: on ? colors.primary : '#9B9B9B' }]}>{t}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: {
    width: 295,
    height: 45,
    alignSelf: 'center',
    borderRadius: 100,
    backgroundColor: 'rgba(0,0,0,0.0287)',
    flexDirection: 'row',
    padding: 5,
  },
  tab: { flex: 1, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: '#fff', boxShadow: '0px 5px 20px rgba(0, 0, 0, 0.1)' },
});
