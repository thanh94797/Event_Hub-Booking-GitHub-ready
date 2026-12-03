import { Image, ImageProps } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useInsets } from '../../utils/layout';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { ImageKey, images } from '../../constants/images';
import type { ImageSrc } from '../../types/models';
import { Icon, SvgName } from '../../icons/Icon';
import { colors, shadows, type } from '../../theme';
import { useI18n } from '../../i18n';

// ---------------------------------------------------------------- Text
export function T({ style, ...p }: TextProps & { style?: StyleProp<TextStyle> }) {
  return <Text allowFontScaling={false} {...p} style={[type.body3, style]} />;
}

// ---------------------------------------------------------------- Ảnh
/** src: khóa ảnh có sẵn trong app, hoặc URL ảnh trên server. */
export function Img({ src, style, ...p }: Omit<ImageProps, 'source'> & { src: ImageSrc }) {
  const source = src in images ? images[src as ImageKey] : { uri: src };
  return <Image source={source} contentFit="cover" transition={150} style={style} {...p} />;
}

// ---------------------------------------------------------------- Nền mờ (Ellipse 66/69/70/71, blur 50)
type Blob = { cx: number; cy: number; rx: number; ry: number; color: string; opacity: number };
const BLOBS: Record<'auth' | 'splash', Blob[]> = {
  auth: [
    { cx: 311, cy: 29, rx: 170, ry: 160, color: '#ECACAD', opacity: 0.55 },
    { cx: 40, cy: 87, rx: 140, ry: 130, color: '#B9DAFB', opacity: 0.45 },
    { cx: 380, cy: 676, rx: 220, ry: 210, color: '#9895EE', opacity: 0.35 },
    { cx: -12, cy: 831, rx: 140, ry: 130, color: '#B9CBFB', opacity: 0.4 },
    { cx: 285, cy: 433, rx: 160, ry: 150, color: '#ECACAD', opacity: 0.25 },
  ],
  splash: [
    { cx: 300, cy: 0, rx: 170, ry: 160, color: '#ECACAD', opacity: 0.6 },
    { cx: 344, cy: 651, rx: 230, ry: 215, color: '#9895EE', opacity: 0.4 },
    { cx: -9, cy: 719, rx: 130, ry: 120, color: '#90A2F8', opacity: 0.45 },
  ],
};

/** Tái tạo các ellipse conic-gradient bị làm mờ (blur 50px) ở nền màn hình xác thực. */
export function SoftBackground({ variant = 'auth' }: { variant?: 'auth' | 'splash' }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 375 812" preserveAspectRatio="xMidYMid slice">
        <Defs>
          {BLOBS[variant].map((b, i) => (
            <RadialGradient key={i} id={`b${i}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={b.color} stopOpacity={b.opacity} />
              <Stop offset="0.55" stopColor={b.color} stopOpacity={b.opacity * 0.45} />
              <Stop offset="1" stopColor={b.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {BLOBS[variant].map((b, i) => (
          <Ellipse key={i} cx={b.cx} cy={b.cy} rx={b.rx} ry={b.ry} fill={`url(#b${i})`} />
        ))}
      </Svg>
    </View>
  );
}

// ---------------------------------------------------------------- Nút chính (Button- Color 271x58)
export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  arrow = true,
  width = 271,
  style,
}: {
  label: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  arrow?: boolean;
  width?: number | `${number}%`;
  style?: StyleProp<ViewStyle>;
}) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [s.primaryBtn, { width, opacity: off ? 0.7 : pressed ? 0.9 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color="#fff" /> : <T style={type.button}>{label}</T>}
      {arrow && (
        <View style={s.primaryArrow}>
          <Icon name="arrow_circle" size={30} />
        </View>
      )}
    </Pressable>
  );
}

// ---------------------------------------------------------------- Nút mạng xã hội (273x56)
export function SocialButton({ provider, onPress }: { provider: 'Google' | 'Facebook'; onPress: () => void }) {
  const { t } = useI18n();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.socialBtn, pressed && { opacity: 0.85 }]}>
      {provider === 'Google' ? <Icon name="google" size={26} /> : <Icon name="facebook" size={30.7} />}
      <T style={[type.mainBody, { marginLeft: 20 }]}>{provider === 'Google' ? t.auth.google : t.auth.facebook}</T>
    </Pressable>
  );
}

// ---------------------------------------------------------------- Thanh tiêu đề (Action Bar- Title)
export function TitleBar({
  title,
  right,
  onBack,
  light,
  style,
}: {
  title?: string;
  right?: React.ReactNode;
  onBack?: (() => void) | null;
  light?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useInsets();
  const { t } = useI18n();
  const back = onBack === undefined ? () => (router.canGoBack() ? router.back() : router.replace('/')) : onBack;
  return (
    <View style={[s.titleBar, { marginTop: insets.top }, style]}>
      {back && (
        <Pressable hitSlop={10} onPress={back} accessibilityLabel={t.common.back} style={{ marginRight: 9 }}>
          <Icon name={light ? 'back_white' : 'back'} size={24} />
        </Pressable>
      )}
      {!!title && <T style={[type.h4, light && { color: '#fff' }, { flex: 1 }]}>{title}</T>}
      {!title && <View style={{ flex: 1 }} />}
      {right}
    </View>
  );
}

export function IconButton({
  name,
  onPress,
  size = 24,
  label,
  style,
  color,
}: {
  name: SvgName;
  onPress?: () => void;
  size?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
  color?: string;
}) {
  return (
    <Pressable hitSlop={10} onPress={onPress} accessibilityLabel={label} style={style}>
      <Icon name={name} size={size} color={color} />
    </Pressable>
  );
}

// ---------------------------------------------------------------- Nhóm avatar "+20 Going"
export function Going({ count, size = 24, fontStyle }: { count: number; size?: number; fontStyle?: TextStyle }) {
  const { t, f } = useI18n();
  const avatars: ImageKey[] = ['going1', 'going2', 'going3'];
  const step = size * (16 / 24);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 }}>
      <View style={{ width: size + step * 2, height: size }}>
        {avatars.map((a, i) => (
          <Img
            key={a}
            src={a}
            style={{
              position: 'absolute',
              left: i * step,
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: size > 30 ? 1.424 : 1,
              borderColor: '#fff',
            }}
          />
        ))}
      </View>
      <T
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        style={[{ fontFamily: type.title3.fontFamily, fontSize: 12, lineHeight: 19, color: colors.going, marginLeft: 10, flexShrink: 1 }, fontStyle]}
      >
        {f(t.common.going, { n: count })}
      </T>
    </View>
  );
}

// ---------------------------------------------------------------- Trạng thái rỗng
export function EmptyState({
  art,
  title,
  description,
  style,
}: {
  art: React.ReactNode;
  title: string;
  description: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ alignItems: 'center' }, style]}>
      {art}
      <T style={[type.h4Medium, { textAlign: 'center', marginTop: 31 }]}>{title}</T>
      <T style={[type.mainBody, { color: colors.sub, textAlign: 'center', width: 268, marginTop: 12 }]}>{description}</T>
    </View>
  );
}

export const s = StyleSheet.create({
  primaryBtn: {
    height: 58,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadows.button,
  },
  primaryArrow: { position: 'absolute', right: 14, top: 14 },
  socialBtn: {
    width: 273,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadows.whiteButton,
  },
  titleBar: { height: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24 },
});
