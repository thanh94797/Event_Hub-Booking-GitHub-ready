import { useEffect, useState } from 'react';
import { Animated, Dimensions, Easing, Keyboard, KeyboardEvent, Platform } from 'react-native';

/**
 * Chiều cao bàn phím (animated) để tự đẩy nội dung lên.
 *
 * Vì sao cần: Expo SDK 58 trên Android luôn chạy edge-to-edge, hệ thống KHÔNG tự
 * thu nhỏ cửa sổ khi bàn phím mở, còn KeyboardAvoidingView không ổn định trên Android.
 * Hook này đọc chiều cao bàn phím thật từ sự kiện của hệ điều hành và áp vào
 * paddingBottom — giống cách Messenger/Zalo đẩy ô nhập tin lên.
 *
 * iOS dùng keyboardWillShow/Hide (chạy cùng nhịp animation của bàn phím),
 * Android dùng keyboardDidShow/Hide (Android không có sự kiện "will").
 */
export function useKeyboardHeight() {
  const [height] = useState(() => new Animated.Value(0));
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';

    // Khoảng cách từ mép trên bàn phím tới đáy cửa sổ (đã gồm thanh điều hướng Android khi edge-to-edge)
    const offsetOf = (e: KeyboardEvent) => {
      const fromTop = e.endCoordinates.screenY > 0 ? Dimensions.get('window').height - e.endCoordinates.screenY : 0;
      return Math.max(e.endCoordinates.height, fromTop);
    };

    const show = (e: KeyboardEvent) => {
      setVisible(true);
      Animated.timing(height, {
        toValue: offsetOf(e),
        duration: ios ? e.duration || 250 : 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false, // thay đổi layout (padding) nên không dùng native driver
      }).start();
    };
    const hide = (e?: KeyboardEvent) => {
      setVisible(false);
      Animated.timing(height, {
        toValue: 0,
        duration: ios ? e?.duration || 250 : 140,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    };

    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', show),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', hide),
      // Bàn phím đổi chiều cao (đổi sang emoji, gợi ý từ...) khi đang mở
      Keyboard.addListener(ios ? 'keyboardWillChangeFrame' : 'keyboardDidChangeFrame', (e) => {
        if (e.endCoordinates.height > 0 && Keyboard.isVisible()) show(e);
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [height]);

  return { height, visible };
}
