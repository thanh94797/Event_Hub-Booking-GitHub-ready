import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet } from 'react-native';

import { Icon } from '../../icons/Icon';
import { useI18n } from '../../i18n';
import { useScreen } from '../../utils/layout';
import { Img } from '../ui/core';
import { EventMapHandle, EventMapProps, PIN } from './types';

// react-native-maps không chạy trên web: dùng ảnh bản đồ trong Figma, rect (-623,-77) 1023x889, độ mờ 0.6
const MAP_W = 1023;
const MAP_H = 889;
const START = { x: -623, y: -77 };

/** Bản đồ ảnh kéo được, ghim theo toạ độ ảnh (mapX, mapY) — dùng cho bản web. */
export const EventMap = forwardRef<EventMapHandle, EventMapProps>(function EventMap({ events, selectedId, onSelect }, ref) {
  const { l } = useI18n();
  const screen = useScreen();
  const [pos] = useState(() => new Animated.ValueXY(START));

  const clamp = useCallback(
    (x: number, y: number) => ({
      x: Math.min(0, Math.max(screen.width - MAP_W, x)),
      y: Math.min(0, Math.max(screen.height - MAP_H, y)),
    }),
    [screen.width, screen.height],
  );

  // Kéo bản đồ: dùng offset của Animated.ValueXY, thả tay thì bật về trong giới hạn ảnh
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
        onPanResponderGrant: () => pos.extractOffset(),
        onPanResponderMove: Animated.event([null, { dx: pos.x, dy: pos.y }], { useNativeDriver: false }),
        onPanResponderRelease: () => {
          pos.flattenOffset();
          pos.stopAnimation((v) => Animated.spring(pos, { toValue: clamp(v.x, v.y), useNativeDriver: false, bounciness: 0 }).start());
        },
      }),
    [pos, clamp],
  );

  const moveTo = useCallback(
    (target: { x: number; y: number }) => Animated.spring(pos, { toValue: target, useNativeDriver: false, bounciness: 0 }).start(),
    [pos],
  );

  useImperativeHandle(ref, () => ({
    focus: (e) => moveTo(clamp(screen.width / 2 - e.mapX - 21, screen.height / 2.6 - e.mapY)),
    locate: async () => {
      moveTo(START);
      return true;
    },
  }));

  return (
    <Animated.View {...pan.panHandlers} style={[st.map, { transform: pos.getTranslateTransform() }]}>
      <Img src="map" style={{ width: MAP_W, height: MAP_H, opacity: 0.6 }} contentFit="fill" />
      {events.map((e) => {
        const on = e.id === selectedId;
        return (
          <Pressable
            key={e.id}
            onPress={() => onSelect(e.id)}
            accessibilityLabel={l(e.title)}
            style={[st.pin, { left: e.mapX, top: e.mapY, transform: [{ scale: on ? 1.15 : 1 }], zIndex: on ? 2 : 1 }]}
          >
            <Icon name={PIN[e.category]} width={42} />
          </Pressable>
        );
      })}
    </Animated.View>
  );
});

const st = StyleSheet.create({
  map: { position: 'absolute', left: 0, top: 0, width: MAP_W, height: MAP_H },
  pin: { position: 'absolute' },
});
