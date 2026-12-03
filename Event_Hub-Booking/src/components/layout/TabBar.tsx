import type { BottomTabBarProps } from 'expo-router/tabs';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, SvgName } from '../../icons/Icon';
import { colors, shadows, type } from '../../theme';
import { useI18n } from '../../i18n';
import { useScreen } from '../../utils/layout';
import { T } from '../ui/core';

// Vị trí tâm từng mục theo Figma (khung 375): Explore 49.5, Events 125.5, (+) 187, Map 253.5, Profile 328.5
const TABS: { route: string; key: 'explore' | 'events' | 'map' | 'profile'; icon: SvgName; cx: number; ink: string[] }[] = [
  { route: 'index', key: 'explore', icon: 'nav_explore', cx: 49.5, ink: ['#5669FF'] },
  { route: 'events', key: 'events', icon: 'nav_events', cx: 125.5, ink: ['#2C3550'] },
  { route: 'map', key: 'map', icon: 'nav_map', cx: 253.5, ink: ['#200E32', '#2C3550'] },
  { route: 'profile', key: 'profile', icon: 'nav_profile', cx: 328.5, ink: ['#2C3550'] },
];

const INACTIVE = '#2C3550';

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { width } = useScreen();
  const { t } = useI18n();
  const k = width / 375;
  const current = state.routes[state.index]?.name;

  return (
    <View style={st.wrap} pointerEvents="box-none">
      <View style={st.bar} />
      {TABS.map((tab) => {
        const active = current === tab.route;
        // Icon gốc: Explore màu xanh, các mục khác màu #2C3550 → đổi màu theo trạng thái
        const replace = Object.fromEntries(tab.ink.map((c) => [c, active ? colors.primary : INACTIVE]));
        return (
          <Pressable
            key={tab.route}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t.tabs[tab.key]}
            // Đổi tab ngay khi chạm xuống (không đợi nhấc tay) để cảm giác phản hồi tức thì
            onPressIn={() => {
              const route = state.routes.find((r) => r.name === tab.route);
              if (route && !active) navigateToTab(route.key);
            }}
            style={[st.item, { left: tab.cx * k - 32 }]}
          >
            <View style={{ opacity: active ? 1 : 0.2 }}>
              <Icon name={tab.icon} size={23} replace={replace} />
            </View>
            <T style={[st.label, { color: active ? colors.primary : INACTIVE, opacity: active ? 1 : 0.2 }]}>{t.tabs[tab.key]}</T>
          </Pressable>
        );
      })}
      <Pressable accessibilityLabel={t.tabs.create} onPress={() => router.push('/create-event')} style={[st.fab, { left: 187 * k - 23 }]}>
        <Icon name="add_box" size={20} />
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 111 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 88, backgroundColor: '#fff', boxShadow: shadows.tabBar },
  item: { position: 'absolute', top: 39, width: 64, alignItems: 'center' },
  label: { ...type.subTitle2, marginTop: 2 },
  fab: {
    position: 'absolute',
    top: 0,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadows.fab,
  },
});
