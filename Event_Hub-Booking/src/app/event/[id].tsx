import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BookingSheet } from '../../components/sheets/BookingSheet';
import { InviteSheet } from '../../components/sheets/InviteSheet';
import { ShareSheet } from '../../components/sheets/ShareSheet';
import { toast } from '../../components/ui/Toast';
import { Going, Img, PrimaryButton, T, TitleBar } from '../../components/ui/core';
import { Icon, SvgName } from '../../icons/Icon';
import { api } from '../../services/api';
import { useApp } from '../../store/AppStore';
import { EventItem } from '../../types/models';
import { colors, shadows, type } from '../../theme';
import { dayRange, longDate, price } from '../../utils/format';
import { useInsets } from '../../utils/layout';
import { useI18n } from '../../i18n';

function InfoRow({ icon, title, sub, op }: { icon: SvgName; title: string; sub: string; op: number }) {
  return (
    <View style={st.info}>
      <View style={st.infoIcon}>
        <View style={[StyleSheet.absoluteFill, { borderRadius: 12, backgroundColor: colors.primary, opacity: op }]} />
        <Icon name={icon} size={30} />
      </View>
      <View style={{ marginLeft: 14, flex: 1 }}>
        <T numberOfLines={1} style={[type.title2, { fontFamily: type.mainBody.fontFamily, opacity: 0.84, lineHeight: 28 }]}>{title}</T>
        <T numberOfLines={1} style={[type.subTitle2, { color: colors.sub }]}>{sub}</T>
      </View>
    </View>
  );
}

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const { t, f, l, lang } = useI18n();
  const insets = useInsets();
  const cached = app.byId(String(id));
  const [fetched, setFetched] = useState<EventItem | null | undefined>(undefined);
  const e = cached ?? fetched ?? undefined;
  const [sheet, setSheet] = useState<'buy' | 'invite' | 'share' | null>(null);
  const [more, setMore] = useState(false);

  // Sự kiện chưa có trong danh sách (vd. mở từ thông báo / liên kết): tải riêng từ server
  useEffect(() => {
    if (cached) return;
    let alive = true;
    api.events
      .get(String(id))
      .then((x) => alive && setFetched(x))
      .catch(() => alive && setFetched(null));
    return () => {
      alive = false;
    };
  }, [id, cached]);

  if (!e && fetched === undefined) {
    return (
      <View style={{ flex: 1 }}>
        <TitleBar title={t.event.details} />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
      </View>
    );
  }

  if (!e) {
    return (
      <View style={{ flex: 1 }}>
        <TitleBar title={t.event.details} />
        <T style={{ textAlign: 'center', marginTop: 40 }}>{t.event.notFound}</T>
      </View>
    );
  }
  const org = app.organizerOf(e);
  const following = app.isFollowing(org.id);
  const marked = app.isBookmarked(e.id);
  const past = new Date(e.end) < new Date();

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 160 }} showsVerticalScrollIndicator={false}>
        {/* image 77: 375x244 @y=-23, gradient đen 94px */}
        <View style={{ height: insets.top + 177, overflow: 'hidden' }}>
          <Img src={e.cover} style={{ position: 'absolute', top: -23, left: 0, right: 0, height: insets.top + 200 }} />
          <LinearGradient colors={['rgba(0,0,0,0.59)', 'rgba(0,0,0,0)']} style={{ height: insets.top + 50 }} />
        </View>

        {/* Going pill 295x60 */}
        <View style={st.goingPill}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Going count={e.going} size={34.2} fontStyle={{ fontSize: 15, lineHeight: 20, marginLeft: 10.4, fontFamily: type.body2.fontFamily }} />
          </View>
          <Pressable onPress={() => setSheet('invite')} style={st.inviteBtn}>
            <T style={[type.subTitle2, { color: '#fff' }]}>{t.common.invite}</T>
          </Pressable>
        </View>

        <T style={[type.h2, st.title]}>{l(e.title)}</T>

        <View style={{ marginTop: 23, gap: 21 }}>
          <InfoRow icon="detail_calendar" title={longDate(e.start, lang)} sub={dayRange(e.start, e.end, lang)} op={0.1} />
          <InfoRow icon="detail_location" title={l(e.venue)} sub={l(e.address)} op={0.12} />
        </View>

        <Pressable onPress={() => router.push({ pathname: '/organizer/[id]', params: { id: org.id } })} style={st.orgRow}>
          <Img src={org.avatar} style={st.orgImg} />
          <View style={{ marginLeft: 13, flex: 1 }}>
            <T style={[type.body2, { color: '#0D0C26' }]}>{org.name}</T>
            <T style={[type.subTitle2, { color: '#706E8F' }]}>{t.event.organizer}</T>
          </View>
          <Pressable onPress={() => app.toggleFollow(org.id)} style={st.follow}>
            <View style={[StyleSheet.absoluteFill, { borderRadius: 7, backgroundColor: colors.primary, opacity: following ? 1 : 0.12 }]} />
            <T style={[type.subTitle2, { color: following ? '#fff' : colors.primary }]}>{following ? t.common.following : t.common.follow}</T>
          </Pressable>
        </Pressable>

        <T style={[type.title1, { marginLeft: 20, marginTop: 21, opacity: 0.84 }]}>{t.event.about}</T>
        <T numberOfLines={more ? undefined : 4} style={st.about}>
          {l(e.description)}
        </T>
        <Pressable onPress={() => setMore((m) => !m)} style={{ marginLeft: 20, marginTop: 4 }}>
          <T style={[type.mainBody, { color: colors.primary }]}>{more ? t.common.showLess : t.common.readMore}</T>
        </Pressable>
      </ScrollView>

      {/* Thanh tiêu đề nổi trên ảnh */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <TitleBar
          title={t.event.details}
          light
          right={
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => setSheet('share')} accessibilityLabel={t.event.share}>
                <BlurView intensity={16} tint="light" style={st.glass}>
                  <Icon name="share_copy" size={20} replace={{ '#EFE9E9': 'transparent', '#7D7E93': '#fff', '#9B9CA8': '#fff' }} />
                </BlurView>
              </Pressable>
              <Pressable
                accessibilityLabel={t.drawer.bookmark}
                onPress={() => {
                  app.toggleBookmark(e.id);
                  toast(marked ? t.event.unbookmarked : t.event.bookmarked);
                }}
              >
                <BlurView intensity={16} tint="light" style={st.glass}>
                  <Icon name="bookmark_white" size={24} replace={marked ? { 'fill="white"': 'fill="#EB5757"', 'stroke="white"': 'stroke="#EB5757"' } : { 'fill="white"': 'fill="none"' }} />
                </BlurView>
              </Pressable>
            </View>
          }
        />
      </View>

      {/* Rectangle 4189: lớp trắng mờ + nút BUY TICKET */}
      <LinearGradient colors={['rgba(255,255,255,0)', '#FFFFFF', '#FFFFFF']} locations={[0, 0.59, 1]} style={st.bottomFade} pointerEvents="box-none">
        <PrimaryButton
          label={past ? t.event.ended : f(t.event.buy, { price: price(e.price) })}
          disabled={past}
          onPress={() => setSheet('buy')}
          style={{ marginBottom: Math.max(20, insets.bottom) }}
        />
      </LinearGradient>

      <BookingSheet visible={sheet === 'buy'} onClose={() => setSheet(null)} event={e} />
      <InviteSheet visible={sheet === 'invite'} onClose={() => setSheet(null)} eventId={e.id} />
      <ShareSheet visible={sheet === 'share'} onClose={() => setSheet(null)} event={e} />
    </View>
  );
}

const st = StyleSheet.create({
  goingPill: {
    width: 295,
    height: 60,
    alignSelf: 'center',
    marginTop: -30,
    borderRadius: 30,
    backgroundColor: '#FEFEFF',
    boxShadow: shadows.going,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 14,
    paddingRight: 14,
  },
  inviteBtn: { width: 67, height: 28, borderRadius: 7, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  title: { marginLeft: 24, marginTop: 20, width: 313 },
  info: { flexDirection: 'row', alignItems: 'center', marginLeft: 21, marginRight: 24 },
  infoIcon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  orgRow: { flexDirection: 'row', alignItems: 'center', marginTop: 24, marginLeft: 24, marginRight: 24 },
  orgImg: { width: 44, height: 44, borderRadius: 12 },
  follow: { width: 60, height: 28, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  about: { ...type.mainBody, lineHeight: 28, marginHorizontal: 20, marginTop: 8 },
  glass: { width: 36, height: 36, borderRadius: 10, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' },
  bottomFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 178, justifyContent: 'flex-end' },
});
