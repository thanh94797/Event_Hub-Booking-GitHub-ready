import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { EventRow } from '../../components/event/EventCards';
import { EventMap } from '../../components/map/EventMap';
import type { EventMapHandle } from '../../components/map/types';
import { CATEGORY_ICON, FilterSheet } from '../../components/sheets/FilterSheet';
import { toast } from '../../components/ui/Toast';
import { T } from '../../components/ui/core';
import { Category, EventItem } from '../../types/models';
import { Icon } from '../../icons/Icon';
import { useApp } from '../../store/AppStore';
import { colors, shadows, type } from '../../theme';
import { matchesFilter } from '../../utils/filter';
import { useInsets } from '../../utils/layout';
import { searchable, useI18n } from '../../i18n';

const CHIPS: { key: Category; color: string }[] = [
  { key: 'sports', color: colors.sports },
  { key: 'music', color: colors.music },
  { key: 'food', color: colors.food },
  { key: 'art', color: colors.art },
];
const CARD_STEP = 327 + 13;
const TAB_BAR = 88;

export default function MapScreen() {
  const app = useApp();
  const { t } = useI18n();
  const insets = useInsets();
  const [cat, setCat] = useState<Category | null>(null);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState(0);
  const [filterOpen, setFilterOpen] = useState(false);
  const list = useRef<FlatList<EventItem>>(null);
  const map = useRef<EventMapHandle>(null);

  const events = useMemo(
    () =>
      app.upcoming.filter(
        (e) =>
          matchesFilter(e, app.filter) &&
          (!cat || e.category === cat) &&
          (!q.trim() || `${searchable(e.title)} ${searchable(e.venue)}`.toLowerCase().includes(q.trim().toLowerCase())),
      ),
    [app.upcoming, app.filter, cat, q],
  );

  const focus = (i: number, scrollList = true) => {
    const e = events[i];
    if (!e) return;
    setSelected(i);
    map.current?.focus(e);
    if (scrollList) list.current?.scrollToOffset({ offset: i * CARD_STEP, animated: true });
  };

  const locate = async () => {
    if (!(await map.current?.locate())) toast(t.map.locationDenied, true);
  };

  const top = Math.max(insets.top - 19, 25);

  return (
    <View style={{ flex: 1, backgroundColor: '#F9F9F9', overflow: 'hidden' }}>
      <StatusBar style="dark" />
      <EventMap
        ref={map}
        events={events}
        selectedId={events[selected]?.id}
        onSelect={(id) => focus(events.findIndex((e) => e.id === id))}
        cityId={app.filter.location}
        topInset={top + 120}
        bottomInset={TAB_BAR + 12 + 120}
      />

      <LinearGradient pointerEvents="none" colors={['#FFFFFF', 'rgba(255,255,255,0)']} style={[st.fade, { top: 0, opacity: 0.43 }]} />

      {/* Ô tìm kiếm 262x51 + nút định vị 51x51 */}
      <View style={[st.topRow, { top }]}>
        <View style={st.searchBox}>
          <Icon name="chevron_left" size={12} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t.map.search}
            placeholderTextColor="rgba(97, 102, 121, 0.5)"
            allowFontScaling={false}
            style={st.searchInput}
          />
        </View>
        <Pressable onPress={locate} style={st.squareBtn} accessibilityLabel={t.map.myLocation}>
          <Icon name="target" size={22} />
        </Pressable>
      </View>

      {/* Chip danh mục (Auto layout: pad 10/13, gap 10, bo 107) */}
      <View style={{ position: 'absolute', top: top + 71, left: 0, right: 0 }}>
        <FlatList
          horizontal
          data={CHIPS}
          keyExtractor={(c) => c.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 25, gap: 11, paddingBottom: 8 }}
          renderItem={({ item: c }) => {
            const on = cat === c.key;
            return (
              <Pressable
                onPress={() => {
                  setCat(on ? null : c.key);
                  setSelected(0);
                }}
                style={[st.chip, on && { backgroundColor: c.color }]}
              >
                <Icon name={CATEGORY_ICON[c.key]} size={19.64} color={on ? '#FFFFFF' : c.color} />
                <T style={[st.chipText, on && { color: '#fff' }]}>{t.categories[c.key]}</T>
              </Pressable>
            );
          }}
        />
      </View>

      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', '#FFFFFF']} locations={[0, 0.59]} style={[st.fade, { bottom: 0, opacity: 0.43 }]} />

      <Pressable onPress={() => setFilterOpen(true)} style={[st.roundBtn, { bottom: TAB_BAR + 12 + 106 + 38 }]} accessibilityLabel={t.common.filters}>
        <Icon name="map_filter" size={27.8} />
      </Pressable>

      {/* Card/Light 327x106, cách nhau 13 */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: TAB_BAR + 12, height: 120 }}>
        {events.length ? (
          <FlatList
            ref={list}
            horizontal
            data={events}
            keyExtractor={(e) => e.id}
            snapToInterval={CARD_STEP}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 24, gap: 13, paddingBottom: 14 }}
            onMomentumScrollEnd={(ev) => focus(Math.round(ev.nativeEvent.contentOffset.x / CARD_STEP), false)}
            renderItem={({ item }) => (
              <View style={{ boxShadow: shadows.mapCard, borderRadius: 16 }}>
                <EventRow event={item} variant="list" />
              </View>
            )}
          />
        ) : (
          <View style={[st.empty]}>
            <T style={{ color: colors.sub }}>{t.map.empty}</T>
          </View>
        )}
      </View>

      <FilterSheet visible={filterOpen} onClose={() => setFilterOpen(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  fade: { position: 'absolute', left: 0, right: 0, height: 181 },
  topRow: { position: 'absolute', left: 25, right: 25, flexDirection: 'row', justifyContent: 'space-between' },
  searchBox: {
    width: 262,
    height: 51,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: '#fff',
    boxShadow: shadows.mapBox,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 15.5,
  },
  searchInput: { flex: 1, height: '100%', marginLeft: 16.5, fontFamily: type.body3.fontFamily, fontSize: 14, color: colors.title, outlineStyle: 'none' } as object,
  squareBtn: {
    width: 51,
    height: 51,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: '#fff',
    boxShadow: shadows.mapBox,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    height: 40,
    borderRadius: 107,
    backgroundColor: '#fff',
    boxShadow: shadows.mapChip,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    gap: 10,
  },
  chipText: { fontFamily: type.body3.fontFamily, fontSize: 16.61, lineHeight: 20, color: colors.title },
  roundBtn: {
    position: 'absolute',
    right: 25,
    width: 51,
    height: 51,
    borderRadius: 25.5,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: '#fff',
    boxShadow: shadows.mapBox,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { marginHorizontal: 24, height: 106, borderRadius: 16, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
