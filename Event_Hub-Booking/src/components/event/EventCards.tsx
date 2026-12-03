import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EventItem } from '../../types/models';
import { Icon } from '../../icons/Icon';
import { useApp } from '../../store/AppStore';
import { colors, shadows, type } from '../../theme';
import { capDate, dayNum, monthBadge, shortDateTime } from '../../utils/format';
import { Going, Img, T } from '../ui/core';
import { useI18n } from '../../i18n';

export const openEvent = (id: string) => router.push({ pathname: '/event/[id]', params: { id } });

/** Thẻ "Upcoming Events" ở Home: 237x255, bo 18, ảnh 218x131. */
export function EventCardLarge({ event }: { event: EventItem }) {
  const app = useApp();
  const { t, l, lang } = useI18n();
  const marked = app.isBookmarked(event.id);
  return (
    <Pressable onPress={() => openEvent(event.id)} style={st.large}>
      <View style={st.largeImgWrap}>
        <Img src={event.thumb} style={StyleSheet.absoluteFill} />
        <BlurView intensity={20} tint="light" style={st.dateBadge}>
          <T style={st.dateDay}>{dayNum(event.start)}</T>
          <T style={st.dateMonth}>{monthBadge(event.start, lang)}</T>
        </BlurView>
        <Pressable
          hitSlop={6}
          accessibilityLabel={t.drawer.bookmark}
          onPress={() => app.toggleBookmark(event.id)}
          style={st.glassBtn}
        >
          <Icon name="bookmark_red" size={14} replace={marked ? undefined : { 'fill="#EB5757"': 'fill="none"' }} />
        </Pressable>
      </View>
      <T numberOfLines={1} style={st.largeTitle}>{l(event.title)}</T>
      <View style={{ marginLeft: 16, marginTop: 10 }}>
        <Going count={event.going} />
      </View>
      <View style={[st.locRow, { marginLeft: 16, marginTop: 10, opacity: 0.5 }]}>
        <Icon name="map_pin" size={16} />
        <T numberOfLines={1} style={[type.subTitle1, { color: '#2B2849', marginLeft: 5, flex: 1 }]}>
          {l(event.venue)}, {l(event.address)}
        </T>
      </View>
    </Pressable>
  );
}

type Variant = 'nearby' | 'search' | 'list';

const V = {
  nearby: { h: 112, r: 18, shadow: shadows.card, img: { l: 10, t: 10 }, textL: 107, top: 15, locBottom: 14 },
  search: { h: 112, r: 16, shadow: shadows.cardSearch, img: { l: 10, t: 10 }, textL: 107, top: 0, locBottom: 0 },
  list: { h: 106, r: 16, shadow: shadows.cardList, img: { l: 8, t: 7 }, textL: 105, top: 9, locBottom: 12 },
} as const;

/** Thẻ sự kiện ngang 327 px: Nearby You (Home) / Search / See All Events. */
export function EventRow({
  event,
  variant = 'list',
  right,
  onPress,
  showBookmark = variant !== 'search',
}: {
  event: EventItem;
  variant?: Variant;
  right?: React.ReactNode;
  onPress?: () => void;
  showBookmark?: boolean;
}) {
  const app = useApp();
  const { t, l, lang } = useI18n();
  const v = V[variant];
  const marked = app.isBookmarked(event.id);
  return (
    <Pressable
      onPress={onPress ?? (() => openEvent(event.id))}
      style={[st.row, { height: v.h, borderRadius: v.r, boxShadow: v.shadow }]}
    >
      <Img src={event.thumb} style={[st.rowImg, { left: v.img.l, top: v.img.t }]} />
      <View style={[st.rowText, { left: v.textL, paddingTop: v.top }, variant === 'search' && { justifyContent: 'center', paddingBottom: 6 }]}>
        {variant === 'list' ? (
          <T style={[type.subTitle1, { color: colors.primary }]}>{shortDateTime(event.start, lang)}</T>
        ) : (
          <T style={[type.subTitle1Cap, { color: colors.primary }]}>{capDate(event.start, lang)}</T>
        )}
        <T numberOfLines={2} style={[variant === 'search' ? type.h1Bold : type.title3, { marginTop: variant === 'search' ? 6 : 4 }]}>
          {l(event.title)}
        </T>
        {variant !== 'search' && (
          <View style={[st.locRow, { position: 'absolute', left: 0, right: 0, bottom: v.locBottom }]}>
            <Icon name="map_pin" size={variant === 'list' ? 14 : 16} replace={{ '#716E90': colors.sub }} />
            <T numberOfLines={1} style={[type.subTitle1, { color: colors.sub, marginLeft: 6, flex: 1 }]}>
              {l(event.venue)} • {l(event.address)}
            </T>
          </View>
        )}
      </View>
      {showBookmark && !right && (
        <Pressable hitSlop={10} onPress={() => app.toggleBookmark(event.id)} style={st.rowMark} accessibilityLabel={t.drawer.bookmark}>
          <Icon name="bookmark_small" size={16} replace={marked ? undefined : { 'fill="#EB5757"': 'fill="none"' }} />
        </Pressable>
      )}
      {right && <View style={st.rowMark}>{right}</View>}
    </Pressable>
  );
}

const st = StyleSheet.create({
  large: { width: 237, height: 255, borderRadius: 18, backgroundColor: '#fff', boxShadow: shadows.card, marginRight: 16 },
  largeImgWrap: { marginLeft: 9, marginTop: 9, width: 218, height: 131, borderRadius: 10, overflow: 'hidden', backgroundColor: '#FFCD6C' },
  dateBadge: {
    position: 'absolute',
    left: 8,
    top: 8,
    width: 45,
    height: 45,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: { fontFamily: type.h4.fontFamily?.replace('400', '700'), fontSize: 18, lineHeight: 20, color: colors.sports },
  dateMonth: { ...type.subTitle2, fontSize: 10, lineHeight: 12, color: colors.sports },
  glassBtn: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 30,
    height: 30,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  largeTitle: { fontFamily: type.mainBody.fontFamily, fontSize: 18, lineHeight: 23, color: '#000', marginLeft: 16, marginTop: 14, width: 198 },
  locRow: { flexDirection: 'row', alignItems: 'center' },
  row: { width: 327, alignSelf: 'center', backgroundColor: '#fff' },
  rowImg: { position: 'absolute', width: 79, height: 92, borderRadius: 10, backgroundColor: '#FFCD6C' },
  rowText: { position: 'absolute', right: 30, top: 0, bottom: 0 },
  rowMark: { position: 'absolute', right: 14, top: 14 },
});
