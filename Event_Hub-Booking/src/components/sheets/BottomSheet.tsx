import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

import { useInsets, useIsFramed, useScreen } from '../../utils/layout';
import { useI18n } from '../../i18n';
import { useKeyboardHeight } from '../../utils/keyboard';

/**
 * Bottom sheet theo Figma (Filter / Invite Friend / Share):
 * nền #060518, lớp kính trắng 50% lệch 14px, sheet bo 38, thanh kéo 26x5.
 */
type Props = {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  height?: number;
  style?: StyleProp<ViewStyle>;
  ghost?: boolean;
};

export function BottomSheet(props: Props) {
  // Chỉ render khi mở → state/animation luôn khởi tạo lại sạch mỗi lần mở
  if (!props.visible) return null;
  return <SheetContent {...props} />;
}

function SheetContent({ onClose, children, height, style, ghost = true }: Props) {
  const insets = useInsets();
  const screen = useScreen();
  const framed = useIsFramed();
  const { t } = useI18n();
  const keyboard = useKeyboardHeight();
  const [y] = useState(() => new Animated.Value(screen.height));

  // Trượt lên khi mở
  useEffect(() => {
    Animated.spring(y, { toValue: 0, useNativeDriver: true, bounciness: 2, speed: 14 }).start();
  }, [y]);

  // Người dùng đóng (chạm nền / kéo xuống / nút Back): trượt xuống rồi mới báo onClose
  const close = useCallback(() => {
    Animated.timing(y, { toValue: screen.height, duration: 200, useNativeDriver: true }).start(() => onClose());
  }, [y, screen.height, onClose]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 6,
        onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (g.dy > 120 || g.vy > 1) close();
          else Animated.spring(y, { toValue: 0, useNativeDriver: true }).start();
        },
      }),
    [y, close],
  );

  const overlay = y.interpolate({ inputRange: [0, screen.height], outputRange: [0.8, 0], extrapolate: 'clamp' });

  return (
    <Modal transparent visible animationType="none" onRequestClose={close} statusBarTranslucent>
      <View style={framed ? st.webOuter : st.root}>
        <View style={framed ? [st.webFrame, { width: screen.width, height: screen.height }] : st.root}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#060518', opacity: overlay }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel={t.common.close} />
          </Animated.View>
          <Animated.View style={[st.bottom, { paddingBottom: keyboard.height }]} pointerEvents="box-none">
            <Animated.View style={{ transform: [{ translateY: y }] }}>
              {ghost && <View style={st.ghost} pointerEvents="none" />}
              <View style={[st.sheet, { paddingBottom: insets.bottom + 16 }, height ? { height } : null, style]}>
                <View {...pan.panHandlers} style={st.handleArea}>
                  <View style={st.handle} />
                </View>
                {children}
              </View>
            </Animated.View>
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  root: { flex: 1 },
  webOuter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  webFrame: { borderRadius: 40, overflow: 'hidden' },
  bottom: { flex: 1, justifyContent: 'flex-end' },
  ghost: {
    position: 'absolute',
    left: 14,
    right: 14,
    top: -13,
    height: 60,
    borderTopLeftRadius: 38,
    borderTopRightRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 38, borderTopRightRadius: 38, maxHeight: 741 },
  handleArea: { alignItems: 'center', paddingTop: 12, paddingBottom: 12 },
  handle: { width: 26, height: 5, borderRadius: 2.5, backgroundColor: 'rgba(178, 178, 178, 0.5)' },
});
