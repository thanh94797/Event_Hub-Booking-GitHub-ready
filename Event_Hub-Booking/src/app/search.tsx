import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { EventRow } from '../components/event/EventCards';
import { FilterSheet } from '../components/sheets/FilterSheet';
import { EmptyState, IconButton, T, TitleBar } from '../components/ui/core';
import { PRICE_MAX } from '../mocks/data';
import { Icon } from '../icons/Icon';
import { useApp } from '../store/AppStore';
import { colors, type } from '../theme';
import { isFilterActive } from '../utils/filter';
import { useI18n } from '../i18n';

/** Search- White Bar: ô tìm 24.33px, nút Filters, thẻ 327x112 cách nhau 16. */
export default function Search() {
  const app = useApp();
  const { t, f } = useI18n();
  const [filterOpen, setFilterOpen] = useState(false);
  const results = app.searchResults;
  const active = isFilterActive(app.filter, PRICE_MAX);

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.search.title} right={<IconButton name="more_v" label={t.search.clearFilter} onPress={app.resetFilter} />} />

      <View style={st.row}>
        <Icon name="search_primary" size={24} />
        <View style={st.divider} />
        <TextInput
          autoFocus
          value={app.query}
          onChangeText={app.setQuery}
          placeholder={t.search.placeholder}
          placeholderTextColor="rgba(0,0,0,0.3)"
          allowFontScaling={false}
          returnKeyType="search"
          style={st.input}
        />
        {!!app.query && (
          <Pressable hitSlop={8} onPress={() => app.setQuery('')} style={{ marginRight: 10 }} accessibilityLabel={t.search.clearQuery}>
            <T style={{ color: colors.sub, fontSize: 16 }}>✕</T>
          </Pressable>
        )}
        <Pressable onPress={() => setFilterOpen(true)} style={st.pill}>
          <Icon name="filter_circle_primary" size={23.75} />
          <T style={st.pillText}>{t.common.filters}{active ? ' •' : ''}</T>
        </Pressable>
      </View>

      {active && (
        <View style={st.activeRow}>
          <T style={{ color: colors.sub }}>{f(t.search.resultCount, { n: results.length })}</T>
          <Pressable hitSlop={8} onPress={app.resetFilter}>
            <T style={{ color: colors.primary }}>{t.search.clearFilter}</T>
          </Pressable>
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={(e) => e.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: 29, paddingBottom: 40, gap: 16 }}
        renderItem={({ item }) => <EventRow event={item} variant="search" />}
        ListEmptyComponent={
          <EmptyState
            style={{ marginTop: 40 }}
            art={<Icon name="empty_events" size={160} />}
            title={t.search.emptyTitle}
            description={t.search.emptyDesc}
          />
        }
      />
      <FilterSheet visible={filterOpen} onClose={() => setFilterOpen(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  row: { height: 32.07, marginTop: 26, marginLeft: 24, marginRight: 24, flexDirection: 'row', alignItems: 'center' },
  divider: { width: 1, height: 26, backgroundColor: '#7974E7', marginLeft: 10 },
  input: {
    flex: 1,
    height: '100%',
    marginLeft: 6,
    fontFamily: type.h4.fontFamily?.replace('400', '300'),
    fontSize: 24.33,
    color: colors.title,
    outlineStyle: 'none',
    paddingVertical: 0,
  } as object,
  pill: { width: 75, height: 32.14, borderRadius: 100, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', paddingLeft: 4.3 },
  pillText: { ...type.subTitle2, color: '#ECEBFC', marginLeft: 3.7 },
  activeRow: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 24, marginTop: 12 },
});
