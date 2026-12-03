import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { Img, T } from '../components/ui/core';
import { ImageKey } from '../constants/images';
import { useApp } from '../store/AppStore';
import { colors, type } from '../theme';
import { useInsets, useScreen } from '../utils/layout';
import { useI18n } from '../i18n';

const PAGES: { title: 'title1' | 'title2' | 'title3'; image: ImageKey }[] = [
  { title: 'title1', image: 'onb1' },
  { title: 'title2', image: 'onb2' },
  { title: 'title3', image: 'onb3' },
];
const PANEL = 288; // Base: 375x288, bo góc trên 48

export default function Onboarding() {
  const { width, height } = useScreen();
  const insets = useInsets();
  const app = useApp();
  const { t } = useI18n();
  const list = useRef<FlatList>(null);
  const [page, setPage] = useState(0);

  const finish = () => {
    app.completeOnboarding();
    router.replace(app.isLoggedIn ? '/(tabs)' : '/sign-in');
  };
  const next = () => (page === 2 ? finish() : list.current?.scrollToIndex({ index: page + 1 }));

  const top = insets.top + (78.5 - 44); // Device/Light/iPhoneX @ y=78.5

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <FlatList
        ref={list}
        data={PAGES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.image}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={32}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={{ width, height }}>
            <View style={[st.device, { top, left: (width - 270) / 2 }]}>
              <LinearGradient colors={['#ECF0F5', '#CCD6E6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.bezel} />
              <Img src={item.image} style={st.screen} contentFit="cover" />
              <View style={st.notch} />
            </View>
            {/* mask: mờ dần về phía dưới (linear-gradient 3.38% → 32.32%) */}
            <LinearGradient
              colors={['rgba(255,255,255,0)', '#fff']}
              style={{ position: 'absolute', left: 0, right: 0, top: top + 306, height: 140 }}
              pointerEvents="none"
            />
          </View>
        )}
      />

      <View style={[st.panel, { width }]}>
        <T style={[type.h5, st.title]}>{t.onboarding[PAGES[page].title]}</T>
        <T style={[type.body2, st.desc]}>{t.onboarding.desc}</T>
        <View style={st.row}>
          <Pressable hitSlop={10} onPress={finish}>
            <T style={[type.title1, { color: '#fff', opacity: 0.5 }]}>{t.onboarding.skip}</T>
          </Pressable>
          <View style={st.dots}>
            {PAGES.map((p, i) => (
              <View key={p.image} style={[st.dot, { opacity: i === page ? 1 : 0.2 }]} />
            ))}
          </View>
          <Pressable hitSlop={10} onPress={next}>
            <T style={[type.title1, { color: '#fff' }]}>{t.onboarding.next}</T>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  device: { position: 'absolute', width: 270, height: 538.5 },
  bezel: { ...StyleSheet.absoluteFill, borderRadius: 42 },
  screen: { position: 'absolute', left: 15, top: 15, width: 240, height: 519, borderRadius: 20 },
  notch: { position: 'absolute', top: 31.7 * 0.66, alignSelf: 'center', width: 61, height: 7.5, borderRadius: 4, backgroundColor: '#DADADA' },
  panel: {
    position: 'absolute',
    bottom: 0,
    height: PANEL,
    backgroundColor: colors.primary,
    borderTopLeftRadius: 48,
    borderTopRightRadius: 48,
    paddingHorizontal: 40,
    paddingTop: 40,
  },
  title: { color: '#fff', textAlign: 'center', minHeight: 68 },
  desc: { color: '#fff', opacity: 0.8, textAlign: 'center', marginTop: 16 },
  row: { position: 'absolute', left: 40, right: 40, bottom: 37, height: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#fff' },
});
