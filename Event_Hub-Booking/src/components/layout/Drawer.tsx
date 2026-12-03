import { router } from 'expo-router';
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, View } from 'react-native';

import { Icon, SvgName } from '../../icons/Icon';
import { useI18n } from '../../i18n';
import { useApp } from '../../store/AppStore';
import { useChat } from '../../store/ChatStore';
import { colors, type } from '../../theme';
import { useInsets, useScreen } from '../../utils/layout';
import { ConfirmDialog } from '../ui/Dialog';
import { toast } from '../ui/Toast';
import { Img, T } from '../ui/core';

const Ctx = createContext<{ open: () => void; close: () => void }>({ open: () => {}, close: () => {} });
export const useDrawer = () => useContext(Ctx);

// Figma "Menu White": Home 1 @287,67 315x679 bo 40 → scale 679/812
const SHIFT = 287;
const SCALE = 679 / 812;

type DrawerKey = 'profile' | 'message' | 'calendar' | 'bookmark' | 'contact' | 'settings' | 'help' | 'signOut';
const ITEMS: { icon: SvgName; key: DrawerKey; to?: string; action?: 'profile' | 'signout' }[] = [
  { icon: 'menu_user', key: 'profile', action: 'profile' },
  { icon: 'menu_message', key: 'message', to: '/messages' },
  { icon: 'menu_calendar', key: 'calendar', to: '/calendar' },
  { icon: 'menu_bookmark', key: 'bookmark', to: '/bookmarks' },
  { icon: 'menu_mail', key: 'contact', to: '/contact' },
  { icon: 'menu_settings', key: 'settings', to: '/settings' },
  { icon: 'menu_help', key: 'help', to: '/help' },
  { icon: 'menu_logout', key: 'signOut', action: 'signout' },
];

export function DrawerContainer({ children, onProfile }: { children: React.ReactNode; onProfile: () => void }) {
  const app = useApp();
  const chat = useChat();
  const { t } = useI18n();
  const insets = useInsets();
  const { width } = useScreen();
  const progress = useState(() => new Animated.Value(0))[0];
  const [isOpen, setIsOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const animate = useCallback(
    (to: 0 | 1, cb?: () => void) => {
      if (to) setIsOpen(true);
      Animated.timing(progress, { toValue: to, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
        if (!to) setIsOpen(false);
        cb?.();
      });
    },
    [progress],
  );
  const api = useMemo(() => ({ open: () => animate(1), close: () => animate(0) }), [animate]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
        onPanResponderMove: (_, g) => progress.setValue(Math.max(0, Math.min(1, 1 + g.dx / SHIFT))),
        onPanResponderRelease: (_, g) => animate(g.dx < -SHIFT / 3 ? 0 : 1),
      }),
    [progress, animate],
  );

  const go = (item: (typeof ITEMS)[number]) => {
    if (item.action === 'signout') return setConfirm(true);
    animate(0, () => {
      if (item.action === 'profile') onProfile();
      else if (item.to) router.push(item.to as never);
    });
  };

  const tx = progress.interpolate({ inputRange: [0, 1], outputRange: [0, SHIFT] });
  const sc = progress.interpolate({ inputRange: [0, 1], outputRange: [1, SCALE] });

  const ghost = (left: number, w: number, h: number, opacity: number) => (
    <Animated.View
      pointerEvents="none"
      style={[
        st.ghost,
        {
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0, opacity] }),
          width: w,
          height: h,
          transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [width, left] }) }],
        },
      ]}
    />
  );

  return (
    <Ctx.Provider value={api}>
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        {/* Menu */}
        <View style={[st.menu, { paddingTop: insets.top + 1 }]}>
          <Img src="avatarAshfak" style={st.avatar} />
          <T style={st.name}>{app.user?.name ?? 'Guest'}</T>
          <View style={{ marginTop: 48.3 }}>
            {ITEMS.map((it) => (
              <Pressable key={it.key} onPress={() => go(it)} style={({ pressed }) => [st.item, pressed && { opacity: 0.6 }]}>
                <View style={{ width: 37, marginLeft: 6 }}>
                  <Icon name={it.icon} />
                </View>
                <T style={type.mainBody}>{t.drawer[it.key]}</T>
                {it.key === 'message' && chat.unreadTotal > 0 && (
                  <View style={st.badge}>
                    <T style={st.badgeText}>{chat.unreadTotal}</T>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => toast(t.drawer.upgradeSoon)} style={[st.upgrade, { bottom: 35 }]}>
            <View style={st.upgradeBg} />
            <Icon name="menu_upgrade" />
            <T style={st.upgradeText}>{t.drawer.upgrade}</T>
          </Pressable>
        </View>

        {/* Hai lớp bóng phía sau (Rectangle 4159/4161) */}
        <View style={[StyleSheet.absoluteFill, { justifyContent: 'center' }]} pointerEvents="none">
          {ghost(251, 271, 580, 1)}
          {ghost(266, 295, 630, 1)}
        </View>

        {/* Màn hình chính */}
        <Animated.View
          {...(isOpen ? pan.panHandlers : {})}
          style={[
            StyleSheet.absoluteFill,
            {
              // borderRadius không chạy được trên native driver -> đổi theo trạng thái
              borderRadius: isOpen ? 40 / SCALE : 0,
              overflow: 'hidden',
              backgroundColor: '#fff',
              transformOrigin: 'left center',
              transform: [{ translateX: tx }, { scale: sc }],
              boxShadow: isOpen ? '0px 20px 50px rgba(18, 13, 38, 0.12)' : undefined,
            },
          ]}
        >
          <View style={{ flex: 1 }} pointerEvents={isOpen ? 'none' : 'auto'}>
            {children}
          </View>
          {isOpen && <Pressable style={StyleSheet.absoluteFill} onPress={api.close} accessibilityLabel={t.drawer.closeMenu} />}
        </Animated.View>
      </View>

      <ConfirmDialog
        visible={confirm}
        title={t.drawer.signOut}
        message={t.drawer.signOutConfirm}
        confirmLabel={t.drawer.signOut}
        cancelLabel={t.common.cancel}
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          animate(0);
          app.signOut();
          router.replace('/sign-in');
        }}
      />
    </Ctx.Provider>
  );
}

const st = StyleSheet.create({
  menu: { ...StyleSheet.absoluteFill, paddingLeft: 24.94 },
  avatar: { width: 60, height: 60, borderRadius: 30 },
  name: { ...type.body3, fontFamily: type.title1.fontFamily, fontSize: 19, lineHeight: 25, marginTop: 12.4, marginLeft: 1 },
  item: { flexDirection: 'row', alignItems: 'center', height: 25, marginBottom: 33 },
  ghost: { position: 'absolute', left: 0, borderRadius: 40, backgroundColor: 'rgba(188, 188, 188, 0.21)' },
  upgrade: { position: 'absolute', left: 26, width: 150, height: 46, borderRadius: 8, flexDirection: 'row', alignItems: 'center', paddingLeft: 17.5 },
  upgradeBg: { ...StyleSheet.absoluteFill, borderRadius: 8, backgroundColor: 'rgba(0, 248, 255, 0.2)', opacity: 0.5 },
  badge: { marginLeft: 10, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: '#F8A85E', alignItems: 'center', justifyContent: 'center' },
  badgeText: { ...type.subTitle2, fontSize: 11, color: '#fff' },
  upgradeText: { fontFamily: type.body3.fontFamily, fontSize: 14, lineHeight: 18, color: colors.cyan, marginLeft: 11 },
});
