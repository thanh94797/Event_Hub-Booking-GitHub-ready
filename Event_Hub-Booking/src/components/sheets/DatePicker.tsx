import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '../../icons/Icon';
import { colors, type } from '../../theme';
import { monthName, weekdayShort } from '../../utils/format';
import { BottomSheet } from './BottomSheet';
import { PrimaryButton, T } from '../ui/core';
import { useI18n } from '../../i18n';

const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** Lưới lịch tháng — dùng chung cho Filter, Create Event và màn Calendar. */
export function MonthGrid({
  month,
  selected,
  onSelect,
  marked,
  minDate,
}: {
  month: Date;
  selected?: Date;
  onSelect: (d: Date) => void;
  marked?: (d: Date) => boolean;
  minDate?: Date;
}) {
  const { lang } = useI18n();
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(first.getDay()).fill(null)];
  for (let d = 1; d <= days; d++) cells.push(new Date(month.getFullYear(), month.getMonth(), d));
  const today = new Date();
  const min = minDate && new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate());
  return (
    <View>
      <View style={st.week}>
        {weekdayShort(lang).map((w) => (
          <T key={w} style={[type.subTitle2, st.cell, { color: colors.sub }]}>{w}</T>
        ))}
      </View>
      <View style={st.grid}>
        {cells.map((d, i) => {
          if (!d) return <View key={i} style={st.cell} />;
          const sel = selected && same(d, selected);
          const disabled = !!min && d < min;
          return (
            <Pressable key={i} disabled={disabled} onPress={() => onSelect(d)} style={st.cell}>
              <View style={[st.day, sel && { backgroundColor: colors.primary }, !sel && same(d, today) && st.today]}>
                <T style={[type.body3, { color: sel ? '#fff' : disabled ? '#C8C8D0' : colors.title }]}>{d.getDate()}</T>
              </View>
              {marked?.(d) && <View style={[st.dot, sel && { backgroundColor: '#fff' }]} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function MonthHeader({ month, onChange }: { month: Date; onChange: (d: Date) => void }) {
  const { lang } = useI18n();
  return (
    <View style={st.header}>
      <Pressable hitSlop={10} onPress={() => onChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
        <Icon name="chevron_left" size={12} replace={{ '#111719': colors.primary }} />
      </Pressable>
      <T style={type.title2}>{monthName(month, lang)}</T>
      <Pressable hitSlop={10} onPress={() => onChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
        <Icon name="chevron_right_primary" size={12} />
      </Pressable>
    </View>
  );
}

export function DatePickerSheet({
  visible,
  value,
  onClose,
  onPick,
}: {
  visible: boolean;
  value: Date;
  onClose: () => void;
  onPick: (d: Date) => void;
}) {
  const { t } = useI18n();
  const [month, setMonth] = useState(new Date(value.getFullYear(), value.getMonth(), 1));
  const [sel, setSel] = useState(value);
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setSel(value);
      setMonth(new Date(value.getFullYear(), value.getMonth(), 1));
    }
  }
  return (
    <BottomSheet visible={visible} onClose={onClose} ghost={false}>
      <View style={{ paddingHorizontal: 20 }}>
        <MonthHeader month={month} onChange={setMonth} />
        <MonthGrid month={month} selected={sel} onSelect={setSel} minDate={new Date()} />
      </View>
      <PrimaryButton label={t.filter.choose} onPress={() => onPick(sel)} style={{ marginTop: 16 }} />
    </BottomSheet>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, marginBottom: 8 },
  week: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center', textAlign: 'center' },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: 1, borderColor: colors.primary },
  dot: { position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 2.5, backgroundColor: colors.music },
});
