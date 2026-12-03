import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Trên web màn hình rộng, app hiển thị trong khung điện thoại đúng kích thước Figma. */
export const FRAME = { width: 375, height: 812 };

export function useIsFramed() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width > 500;
}

/** Kích thước màn hình thực tế mà app được vẽ. */
export function useScreen() {
  const win = useWindowDimensions();
  const framed = useIsFramed();
  return framed ? { width: FRAME.width, height: Math.min(FRAME.height, win.height) } : win;
}

/** Inset an toàn; trên web giả lập thanh trạng thái iPhone (44) như thiết kế. */
export function useInsets() {
  const i = useSafeAreaInsets();
  if (Platform.OS === 'web') return { ...i, top: Math.max(i.top, 44), bottom: Math.max(i.bottom, 0) };
  return i;
}
