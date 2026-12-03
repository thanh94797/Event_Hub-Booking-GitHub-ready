import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { EventRow } from '../components/event/EventCards';
import { IconButton, T, TitleBar } from '../components/ui/core';
import { useApp } from '../store/AppStore';
import { colors, type } from '../theme';
import { useInsets } from '../utils/layout';
import { useI18n } from '../i18n';

type Sort = 'date' | 'priceLow' | 'priceHigh' | 'popular';
const SORTS: { key: Sort; label: 'sortDate' | 'sortPriceLow' | 'sortPriceHigh' | 'sortPopular' }[] = [
  { key: 'date', label: 'sortDate' },
  { key: 'priceLow', label: 'sortPriceLow' },
  { key: 'priceHigh', label: 'sortPriceHigh' },
  { key: 'popular', label: 'sortPopular' },
];

/** See All Events: danh sách thẻ 327x106, cách nhau 12. */
export default function SeeAllEvents() {
  const app = useApp();
  const { t } = useI18n();
  const [sort, setSort] = useState<Sort>('date');
  const [menu, setMenu] = useState(false);
  const insets = useInsets();

  const list = useMemo(() => {
    const l = [...app.upcoming];
    if (sort === 'priceLow') l.sort((a, b) => a.price - b.price);
    if (sort === 'priceHigh') l.sort((a, b) => b.price - a.price);
    if (sort === 'popular') l.sort((a, b) => b.going - a.going);
    return l;
  }, [app.upcoming, sort]);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar
        title={t.seeAll.title}
        right={
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <IconButton name="search_dark" label={t.common.search} onPress={() => router.push('/search')} />
            <IconButton name="more_v" label={t.seeAll.sort} onPress={() => setMenu((m) => !m)} />
          </View>
        }
      />
      <FlatList
        data={list}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingTop: 20, paddingBottom: 40, gap: 12 }}
        renderItem={({ item }) => <EventRow event={item} variant="list" />}
      />
      {menu && (
        <>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenu(false)} />
          <View style={[st.menu, { top: insets.top + 44 }]}>
            {SORTS.map((s) => (
              <Pressable
                key={s.key}
                onPress={() => {
                  setSort(s.key);
                  setMenu(false);
                }}
                style={st.menuItem}
              >
                <T style={[type.body3, s.key === sort && { color: colors.primary }]}>{t.seeAll[s.label]}</T>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  menu: { position: 'absolute', right: 24, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 6, boxShadow: '0px 10px 35px rgba(87, 92, 138, 0.18)' },
  menuItem: { paddingHorizontal: 16, paddingVertical: 10 },
});
