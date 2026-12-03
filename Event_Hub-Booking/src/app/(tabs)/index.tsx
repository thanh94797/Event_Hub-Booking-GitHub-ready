import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BottomSheet } from '../../components/sheets/BottomSheet';
import { useDrawer } from '../../components/layout/Drawer';
import { EventCardLarge, EventRow } from '../../components/event/EventCards';
import { CATEGORY_ICON, FilterSheet } from '../../components/sheets/FilterSheet';
import { InviteSheet } from '../../components/sheets/InviteSheet';
import { Img, T } from '../../components/ui/core';
import { CITIES, cityById } from '../../mocks/data';
import { Category } from '../../types/models';
import { Icon } from '../../icons/Icon';
import { useApp } from '../../store/AppStore';
import { colors, shadows, type } from '../../theme';
import { useInsets } from '../../utils/layout';
import { useI18n } from '../../i18n';

const CHIPS: { key: Category; color: string }[] = [
  { key: 'sports', color: colors.sports },
  { key: 'music', color: colors.music },
  { key: 'food', color: colors.food },
  { key: 'art', color: colors.art },
];

export function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  const { t } = useI18n();
  return (
    <View style={st.section}>
      <T style={[type.title1, { opacity: 0.84 }]}>{title}</T>
      {onSeeAll && (
        <Pressable hitSlop={8} onPress={onSeeAll} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T style={{ color: colors.sub }}>{t.common.seeAll}</T>
          <Icon name="see_all_arrow" size={8} style={{ marginLeft: 4 }} />
        </Pressable>
      )}
    </View>
  );
}

export default function Home() {
  const app = useApp();
  const drawer = useDrawer();
  const insets = useInsets();
  const { t, l } = useI18n();
  const [city, setCity] = useState(CITIES[0].id);
  const [cityOpen, setCityOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);

  const upcoming = app.homeCategory ? app.upcoming.filter((e) => e.category === app.homeCategory) : app.upcoming;
  const nearby = app.upcoming.slice(0, 4);
  const top = insets.top;

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        {/* Header: Rectangle 1 — 375x179, #4A43EC, bo dưới 33 */}
        <View style={[st.header, { height: top + 135 }]}>
          <View style={[st.topRow, { marginTop: top }]}>
            <Pressable hitSlop={10} onPress={drawer.open} accessibilityLabel={t.drawer.openMenu}>
              <Icon name="menu" size={24} />
            </Pressable>
            <Pressable onPress={() => setCityOpen(true)} style={{ alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <T style={[type.subTitle2, { color: '#fff', opacity: 0.7 }]}>{t.home.currentLocation}</T>
                <View style={st.caret} />
              </View>
              <T style={[type.subTitle1, { fontFamily: type.title3.fontFamily, color: '#F4F4FE' }]}>{l(cityById(city).name)}</T>
            </Pressable>
            <Pressable onPress={() => router.push('/notifications')} accessibilityLabel={t.home.notifications} style={st.bell}>
              <Icon name="bell" size={24} />
              {app.unread > 0 && <View style={st.bellDot} />}
            </Pressable>
          </View>

          <View style={st.searchRow}>
            <Pressable onPress={() => router.push('/search')} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Icon name="search_white" size={24} />
              <View style={st.divider} />
              <T style={st.searchPh}>{t.home.search}</T>
            </Pressable>
            <Pressable onPress={() => setFilterOpen(true)} style={st.filterPill}>
              <Icon name="filter_circle" size={23.75} />
              <T style={st.filterText}>{t.common.filters}</T>
            </Pressable>
          </View>
        </View>

        {/* Chips danh mục nằm đè lên mép header (y = 157) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: -22 }}
          contentContainerStyle={{ paddingHorizontal: 24, gap: 11.28, paddingBottom: 12 }}
        >
          {CHIPS.map((c) => {
            const on = app.homeCategory === c.key;
            return (
              <Pressable
                key={c.key}
                onPress={() => app.setHomeCategory(c.key)}
                style={[st.chip, { backgroundColor: c.color }, on && st.chipOn]}
              >
                <Icon name={CATEGORY_ICON[c.key]} size={17.73} />
                <T style={[type.body2, { color: '#fff', marginLeft: 8.3 }]}>{t.categories[c.key]}</T>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ marginTop: 10 }}>
          <SectionHeader title={t.home.upcoming} onSeeAll={() => router.push('/events-all')} />
        </View>
        <FlatList
          horizontal
          data={upcoming}
          keyExtractor={(e) => e.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingLeft: 24, paddingRight: 8, paddingTop: 10, paddingBottom: 29 }}
          renderItem={({ item }) => <EventCardLarge event={item} />}
          ListEmptyComponent={
            <View style={{ width: 327, height: 255, alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ color: colors.sub }}>{t.home.emptyCategory}</T>
            </View>
          }
        />

        {/* Invite your friends: 328x127, rgba(0,248,255,0.16), bo 12 */}
        <View style={st.invite}>
          <Img src="gift" style={st.gift} contentFit="contain" />
          <T style={[type.title1, { marginLeft: 18, marginTop: 13 }]}>{t.home.inviteTitle}</T>
          <T style={[type.subTitle1, { color: '#484D70', marginLeft: 18 }]}>{t.home.inviteDesc}</T>
          <Pressable onPress={() => setInviteOpen(true)} style={st.inviteBtn}>
            <T style={[type.subTitle2, { color: '#fff', lineHeight: 23 }]}>{t.home.inviteBtn}</T>
          </Pressable>
        </View>

        <View style={{ marginTop: 24 }}>
          <SectionHeader title={t.home.nearby} onSeeAll={() => router.navigate('/(tabs)/map')} />
        </View>
        <View style={{ gap: 14, marginTop: 10 }}>
          {nearby.map((e) => (
            <EventRow key={e.id} event={e} variant="nearby" />
          ))}
        </View>
      </ScrollView>

      <BottomSheet visible={cityOpen} onClose={() => setCityOpen(false)} ghost={false}>
        <T style={[type.h4Medium, { marginLeft: 24, marginBottom: 8 }]}>{t.home.currentLocation}</T>
        {CITIES.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => {
              setCity(c.id);
              setCityOpen(false);
            }}
            style={st.cityItem}
          >
            <Icon name="pin_primary" size={18} />
            <T style={[type.mainBody, { marginLeft: 12, flex: 1 }, c.id === city && { color: colors.primary }]}>{l(c.name)}</T>
          </Pressable>
        ))}
      </BottomSheet>
      <FilterSheet visible={filterOpen} onClose={() => setFilterOpen(false)} onApply={() => router.push('/search')} />
      <InviteSheet visible={inviteOpen} onClose={() => setInviteOpen(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  header: { backgroundColor: colors.primaryDeep, borderBottomLeftRadius: 33, borderBottomRightRadius: 33 },
  topRow: { height: 36, marginHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  caret: {
    marginLeft: 4,
    width: 0,
    height: 0,
    borderLeftWidth: 4,
    borderRightWidth: 4,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FCFCFC',
    opacity: 0.9,
  },
  bell: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    left: 20,
    top: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#02E9FE',
    borderWidth: 1.5,
    borderColor: '#524CE0',
  },
  searchRow: { marginTop: 20, height: 32.14, marginHorizontal: 24, flexDirection: 'row', alignItems: 'center' },
  divider: { width: 1, height: 20, backgroundColor: '#7974E7', marginLeft: 10 },
  searchPh: { fontFamily: type.body3.fontFamily, fontSize: 20.33, lineHeight: 26, letterSpacing: -1, color: '#fff', opacity: 0.3, marginLeft: 7 },
  filterPill: {
    width: 75,
    height: 32.14,
    borderRadius: 50,
    backgroundColor: colors.filterPill,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 4.29,
  },
  filterText: { fontFamily: type.body3.fontFamily, fontSize: 12.03, lineHeight: 16, color: '#fff', marginLeft: 3.7 },
  chip: {
    height: 39.06,
    borderRadius: 20.96,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16.49,
    paddingRight: 16.5,
    boxShadow: shadows.chip,
  },
  chipOn: { borderWidth: 2, borderColor: '#fff' },
  section: { height: 34, marginHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  invite: { width: 328, height: 127, alignSelf: 'center', borderRadius: 12, overflow: 'hidden', backgroundColor: 'rgba(0, 248, 255, 0.16)' },
  gift: { position: 'absolute', left: 116, top: -7, width: 263, height: 164 },
  inviteBtn: { position: 'absolute', left: 18, top: 77, width: 72, height: 32, borderRadius: 5, backgroundColor: colors.cyan, alignItems: 'center', justifyContent: 'center' },
  cityItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 12 },
});
