import { router } from 'expo-router';
import React, { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { DatePickerSheet } from '../components/sheets/DatePicker';
import { CATEGORY_ICON } from '../components/sheets/FilterSheet';
import { toast } from '../components/ui/Toast';
import { PrimaryButton, T, TitleBar } from '../components/ui/core';
import { ImageKey } from '../constants/images';
import { Category } from '../types/models';
import { Icon } from '../icons/Icon';
import { useApp } from '../store/AppStore';
import { colors, shadows, type } from '../theme';
import { ddmmyyyy } from '../utils/format';
import { useI18n } from '../i18n';
import { useKeyboardHeight } from '../utils/keyboard';

const CATS: { key: Category; color: string; thumb: ImageKey }[] = [
  { key: 'sports', color: colors.sports, thumb: 'evSneakers' },
  { key: 'music', color: colors.music, thumb: 'evGuitar' },
  { key: 'food', color: colors.food, thumb: 'evCollage' },
  { key: 'art', color: colors.art, thumb: 'evLeadership' },
];
const HOURS = [8, 10, 12, 14, 16, 18, 20, 22];

function Field({ label, error, ...p }: React.ComponentProps<typeof TextInput> & { label: string; error?: string | null }) {
  return (
    <View style={{ marginTop: 16 }}>
      <T style={st.label}>{label}</T>
      <TextInput placeholderTextColor={colors.sub} allowFontScaling={false} {...p} style={[st.input, !!error && { borderColor: colors.red }, p.multiline && { height: 100, paddingTop: 14, textAlignVertical: 'top' }]} />
      {!!error && <T style={[type.subTitle2, { color: colors.red, marginTop: 4 }]}>{error}</T>}
    </View>
  );
}

/** Tạo sự kiện mới (nút + ở thanh điều hướng). */
export default function CreateEvent() {
  const app = useApp();
  const keyboard = useKeyboardHeight();
  const { t, f: fmt, tk } = useI18n();
  const [saving, setSaving] = useState(false);
  const [f, setF] = useState({ title: '', venue: '', address: '', price: '200000', desc: '' });
  const [cat, setCat] = useState<Category>('music');
  const [date, setDate] = useState(() => new Date(Date.now() + 3 * 86400000));
  const [hour, setHour] = useState(18);
  const [pick, setPick] = useState(false);
  const [err, setErr] = useState<Record<string, string | null>>({});
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  const submit = async () => {
    const p = Number(f.price);
    const e = {
      title: f.title.trim().length < 3 ? t.create.errName : null,
      venue: !f.venue.trim() ? t.create.errVenue : null,
      address: !f.address.trim() ? t.create.errAddress : null,
      price: !f.price.trim() || Number.isNaN(p) || p < 0 || p > 100_000_000 ? t.create.errPrice : null,
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour);
    const c = CATS.find((x) => x.key === cat)!;
    setSaving(true);
    const r = await app.addEvent({
      title: f.title.trim(),
      description: f.desc.trim() || undefined,
      category: cat,
      start: start.toISOString(),
      venue: f.venue.trim(),
      address: f.address.trim(),
      price: p,
      thumb: c.thumb,
    });
    setSaving(false);
    if (!r.ok) return toast(tk(r.message!, r.params), true);
    toast(fmt(t.create.created, { name: f.title.trim() }));
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.create.title} />
      <Animated.View style={{ flex: 1, paddingBottom: keyboard.height }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <Field label={t.create.name} placeholder={t.create.namePh} value={f.title} onChangeText={set('title')} error={err.title} />

          <T style={[st.label, { marginTop: 16 }]}>{t.create.category}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {CATS.map((c) => {
              const on = cat === c.key;
              return (
                <Pressable key={c.key} onPress={() => setCat(c.key)} style={[st.chip, { backgroundColor: on ? c.color : '#fff' }, !on && st.chipOff]}>
                  <Icon name={CATEGORY_ICON[c.key]} size={17.73} color={on ? '#FFFFFF' : c.color} />
                  <T style={[type.body2, { marginLeft: 8, color: on ? '#fff' : colors.title }]}>{t.categories[c.key]}</T>
                </Pressable>
              );
            })}
          </View>

          <T style={[st.label, { marginTop: 16 }]}>{t.create.datetime}</T>
          <Pressable onPress={() => setPick(true)} style={[st.input, { flexDirection: 'row', alignItems: 'center' }]}>
            <Icon name="calendar_primary" width={21} />
            <T style={[type.body2, { marginLeft: 12 }]}>{ddmmyyyy(date)}</T>
          </Pressable>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {HOURS.map((h) => (
              <Pressable key={h} onPress={() => setHour(h)} style={[st.hour, hour === h && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                <T style={{ color: hour === h ? '#fff' : colors.sub }}>{`${h}:00`}</T>
              </Pressable>
            ))}
          </View>

          <Field label={t.create.venue} placeholder={t.create.venuePh} value={f.venue} onChangeText={set('venue')} error={err.venue} />
          <Field label={t.create.address} placeholder={t.create.addressPh} value={f.address} onChangeText={set('address')} error={err.address} />
          <Field label={t.create.price} keyboardType="numeric" value={f.price} onChangeText={set('price')} error={err.price} />
          <Field label={t.create.desc} placeholder={t.create.descPh} multiline value={f.desc} onChangeText={set('desc')} />

          <PrimaryButton label={t.create.submit} loading={saving} onPress={submit} style={{ marginTop: 28 }} />
        </ScrollView>
      </Animated.View>
      <DatePickerSheet visible={pick} value={date} onClose={() => setPick(false)} onPick={(d) => { setDate(d); setPick(false); }} />
    </View>
  );
}

const st = StyleSheet.create({
  label: { ...type.title2, lineHeight: 24, marginBottom: 8 },
  input: { ...type.body3, height: 56, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, color: colors.title, outlineStyle: 'none' } as object,
  chip: { height: 39, borderRadius: 21, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, boxShadow: shadows.chip },
  chipOff: { borderWidth: 1, borderColor: colors.borderLight, boxShadow: undefined },
  hour: { paddingHorizontal: 14, height: 36, borderRadius: 10, borderWidth: 1, borderColor: '#E6E6E6', alignItems: 'center', justifyContent: 'center' },
});
