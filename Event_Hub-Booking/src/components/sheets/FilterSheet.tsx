import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { CITIES, cityById, DEFAULT_FILTER, PRICE_MAX, PRICE_STEP } from '../../mocks/data';
import { Category, DateFilter, Filter } from '../../types/models';
import { Icon, SvgName } from '../../icons/Icon';
import { useApp } from '../../store/AppStore';
import { colors, shadows, type } from '../../theme';
import { ddmmyyyy, price } from '../../utils/format';
import { BottomSheet } from './BottomSheet';
import { DatePickerSheet } from './DatePicker';
import { T } from '../ui/core';
import { useI18n } from '../../i18n';

export const CATEGORY_ICON: Record<Category, SvgName> = {
  sports: 'cat_sports',
  music: 'cat_music',
  art: 'cat_art',
  food: 'cat_food',
};
const CATS: Category[] = ['sports', 'music', 'art', 'food'];

// Biểu đồ cột giá (Group 18300/18301): x, chiều cao
const BARS: [number, number][] = [
  [104, 19], [118, 51], [132, 38], [147, 29], [161, 25], [175, 29], [189, 38], [204, 29], [218, 25], [232, 29], [246, 38],
];
const TRACK_L = 20;
const TRACK_W = 333;

function RangeSlider({ min, max, onChange }: { min: number; max: number; onChange: (a: number, b: number) => void }) {
  const { t } = useI18n();
  const toX = (v: number) => (v / PRICE_MAX) * TRACK_W;
  const toV = (x: number) => Math.round(((Math.max(0, Math.min(TRACK_W, x)) / TRACK_W) * PRICE_MAX) / PRICE_STEP) * PRICE_STEP;
  // Ref chỉ được đọc/ghi trong handler kéo-thả (không đọc khi render).
  const vals = useRef({ min, max });
  const start = useRef(0);
  useEffect(() => {
    vals.current = { min, max };
  }, [min, max]);

  const make = (which: 'min' | 'max') =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => (start.current = toX(vals.current[which])),
      onPanResponderMove: (_, g) => {
        const v = toV(start.current + g.dx);
        const cur = vals.current;
        const next = which === 'min' ? { min: Math.min(v, cur.max - PRICE_STEP), max: cur.max } : { min: cur.min, max: Math.max(v, cur.min + PRICE_STEP) };
        vals.current = next;
        onChange(next.min, next.max);
      },
    });
  // PanResponder tạo một lần; các ref bên trong chỉ dùng khi có sự kiện chạm (cảnh báo của lint là nhầm)
  // eslint-disable-next-line react-hooks/refs
  const [pMin] = useState(() => make('min'));
  // eslint-disable-next-line react-hooks/refs
  const [pMax] = useState(() => make('max'));

  const thumb = (v: number, pan: ReturnType<typeof make>, label: string) => (
    <View {...pan.panHandlers} accessibilityLabel={label} style={[st.thumb, { left: TRACK_L + toX(v) - 17.5 }]}>
      <Icon name="slider_arrows" size={16} />
    </View>
  );

  return (
    <View style={{ height: 66, marginTop: 15 }}>
      {BARS.map(([x, h]) => (
        <View key={x} style={[st.bar, { left: x, height: h, top: 51 - h }]} />
      ))}
      <View style={[st.track, { left: TRACK_L, width: TRACK_W, opacity: 0.2 }]} />
      <View style={[st.track, { left: TRACK_L + toX(min), width: toX(max) - toX(min) }]} />
      {thumb(min, pMin, t.filter.minPrice)}
      {thumb(max, pMax, t.filter.maxPrice)}
    </View>
  );
}

export function FilterSheet({ visible, onClose, onApply }: { visible: boolean; onClose: () => void; onApply?: () => void }) {
  const app = useApp();
  const { t, l } = useI18n();
  const [f, setF] = useState<Filter>(app.filter);
  const [calendar, setCalendar] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [prevVisible, setPrevVisible] = useState(visible);
  // Mỗi lần mở sheet: nạp lại bộ lọc đang áp dụng
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) setF(app.filter);
  }

  const toggleCat = (c: Category) =>
    setF((x) => ({ ...x, categories: x.categories.includes(c) ? x.categories.filter((k) => k !== c) : [...x.categories, c] }));
  const setDate = (d: DateFilter) => setF((x) => ({ ...x, date: x.date === d ? 'any' : d }));

  const chip = (label: string, d: DateFilter, w: number) => {
    const on = f.date === d;
    return (
      <Pressable onPress={() => setDate(d)} style={[st.chip, { width: w }, on && st.chipOn]}>
        <T style={[type.body2, { color: on ? '#fff' : colors.sub }]}>{label}</T>
      </Pressable>
    );
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} height={741}>
      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        <T style={st.title}>{t.filter.title}</T>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 15.6 }} style={{ marginTop: 20 }}>
          {CATS.map((c) => {
            const on = f.categories.includes(c);
            return (
              <Pressable key={c} onPress={() => toggleCat(c)} style={{ alignItems: 'center', width: 63.29 }}>
                <View style={[st.catCircle, on ? st.catOn : st.catOff]}>
                  <Icon name={CATEGORY_ICON[c]} size={29.53} color={on ? '#FFFFFF' : '#B6B6B6'} />
                </View>
                <T style={[type.body3, { marginTop: 10.7 }]}>{t.categories[c]}</T>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={{ paddingHorizontal: 20 }}>
          <T style={[type.mainBody, st.label, { marginTop: 27 }]}>{t.filter.time}</T>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            {chip(t.filter.today, 'today', 95)}
            {chip(t.filter.tomorrow, 'tomorrow', 105)}
            {chip(t.filter.week, 'week', 103)}
          </View>
          <Pressable onPress={() => setCalendar(true)} style={[st.chip, st.calendarChip, f.date === 'custom' && { borderColor: colors.primary }]}>
            <Icon name="calendar_primary" width={21} />
            <T style={[type.body2, { color: colors.sub, marginLeft: 13, flex: 1 }]}>
              {f.date === 'custom' && f.customDate ? ddmmyyyy(new Date(f.customDate)) : t.filter.chooseDate}
            </T>
            <Icon name="chevron_right_primary" size={12} />
          </Pressable>

          <T style={[type.mainBody, st.label, { marginTop: 26 }]}>{t.filter.location}</T>
          <Pressable onPress={() => setCityOpen((o) => !o)} style={st.location}>
            <View style={st.locIcon}>
              <View style={st.locInner}>
                <Icon name="pin_primary" size={15} />
              </View>
            </View>
            <T style={[type.mainBody, { marginLeft: 18, flex: 1 }]}>{l(cityById(f.location).name)}</T>
            <View style={{ transform: [{ rotate: cityOpen ? '90deg' : '0deg' }] }}>
              <Icon name="chevron_right_primary" size={12} />
            </View>
          </Pressable>
          {cityOpen && (
            <View style={st.cityList}>
              {CITIES.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => {
                    setF((x) => ({ ...x, location: c.id }));
                    setCityOpen(false);
                  }}
                  style={st.cityItem}
                >
                  <T style={[type.body2, c.id === f.location && { color: colors.primary }]}>{l(c.name)}</T>
                </Pressable>
              ))}
            </View>
          )}

          <View style={[st.priceRow, { marginTop: 24 }]}>
            <T style={[type.mainBody, st.label]}>{t.filter.price}</T>
            <T style={[type.mainBody, st.label, { fontSize: 18, color: colors.primary }]}>
              {price(f.priceMin)} - {price(f.priceMax)}
            </T>
          </View>
        </View>
        <RangeSlider min={f.priceMin} max={f.priceMax} onChange={(a, b) => setF((x) => ({ ...x, priceMin: a, priceMax: b }))} />

        <View style={st.buttons}>
          <Pressable
            onPress={() => {
              setF(DEFAULT_FILTER);
              app.resetFilter();
            }}
            style={[st.btn, st.reset]}
          >
            <T style={[type.button, { color: colors.title, fontFamily: type.title3.fontFamily }]}>{t.filter.reset}</T>
          </Pressable>
          <Pressable
            onPress={() => {
              app.setFilter(f);
              onClose();
              onApply?.();
            }}
            style={[st.btn, st.apply]}
          >
            <T style={[type.button, { fontFamily: type.title3.fontFamily }]}>{t.filter.apply}</T>
          </Pressable>
        </View>
      </ScrollView>

      <DatePickerSheet
        visible={calendar}
        value={f.customDate ? new Date(f.customDate) : new Date()}
        onClose={() => setCalendar(false)}
        onPick={(d) => {
          setF((x) => ({ ...x, date: 'custom', customDate: d.toISOString() }));
          setCalendar(false);
        }}
      />
    </BottomSheet>
  );
}

export { PRICE_MAX };

const st = StyleSheet.create({
  title: { ...type.h4, fontSize: 25, lineHeight: 33, marginLeft: 20 },
  catCircle: { width: 63.29, height: 63.29, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  catOn: { backgroundColor: colors.primary, boxShadow: shadows.filterActive },
  catOff: { backgroundColor: '#fff', borderWidth: 0.867, borderColor: colors.borderLight },
  label: { lineHeight: 34 },
  chip: { height: 42, borderRadius: 10, borderWidth: 1, borderColor: '#E6E6E6', alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  calendarChip: { width: 241, marginTop: 14, flexDirection: 'row', justifyContent: 'flex-start', paddingLeft: 14, paddingRight: 22 },
  location: {
    height: 60,
    marginTop: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 8,
    paddingRight: 20,
  },
  locIcon: { width: 45, height: 45, borderRadius: 11.89, backgroundColor: 'rgba(86,105,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  locInner: { width: 30.79, height: 30.79, borderRadius: 10.19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  cityList: { borderWidth: 1, borderColor: colors.borderLight, borderRadius: 15, marginTop: 8, paddingVertical: 4 },
  cityItem: { paddingHorizontal: 18, paddingVertical: 8 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bar: { position: 'absolute', width: 14, borderTopLeftRadius: 7, borderTopRightRadius: 7, backgroundColor: '#E7E7E7' },
  track: { position: 'absolute', top: 49.5, height: 3, backgroundColor: colors.primary, borderRadius: 2 },
  thumb: {
    position: 'absolute',
    top: 31,
    width: 35,
    height: 35,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttons: { flexDirection: 'row', gap: 19, paddingHorizontal: 20, marginTop: 44 },
  btn: { height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  reset: { width: 130, borderWidth: 1, borderColor: colors.borderLight },
  apply: { flex: 1, backgroundColor: colors.primary },
});
