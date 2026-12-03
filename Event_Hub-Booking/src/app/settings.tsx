import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { T, TitleBar } from '../components/ui/core';
import { Toggle } from '../components/ui/Toggle';
import { LANGS, useI18n } from '../i18n';
import { colors, type } from '../theme';

const ITEMS = [
  { key: 'push', def: true },
  { key: 'reminder', def: true },
  { key: 'email', def: false },
] as const;
const KEY = 'eventhub-settings';

export default function Settings() {
  const { t, lang, setLang } = useI18n();
  const [v, setV] = useState<Record<string, boolean>>(Object.fromEntries(ITEMS.map((i) => [i.key, i.def])));

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((r) => r && setV((x) => ({ ...x, ...JSON.parse(r) })));
  }, []);

  const set = (k: string, b: boolean) =>
    setV((x) => {
      const n = { ...x, [k]: b };
      AsyncStorage.setItem(KEY, JSON.stringify(n));
      return n;
    });

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.settings.title} />
      <View style={{ padding: 24 }}>
        <T style={[type.title2, { lineHeight: 24 }]}>{t.settings.language}</T>
        <View style={st.langRow}>
          {LANGS.map((l) => {
            const on = l.key === lang;
            return (
              <Pressable
                key={l.key}
                onPress={() => setLang(l.key)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[st.lang, on && st.langOn]}
              >
                <T style={[type.body2, { color: on ? '#fff' : colors.sub }]}>{l.label}</T>
              </Pressable>
            );
          })}
        </View>

        {ITEMS.map((i) => (
          <View key={i.key} style={st.row}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <T style={type.title3}>{t.settings[i.key]}</T>
              <T style={{ color: colors.sub }}>{t.settings[`${i.key}Sub`]}</T>
            </View>
            <Toggle value={v[i.key]} onChange={(b) => set(i.key, b)} />
          </View>
        ))}
        <View style={st.row}>
          <T style={[type.title3, { flex: 1 }]}>{t.settings.version}</T>
          <T style={{ color: colors.sub }}>{Constants.expoConfig?.version ?? '1.0.0'}</T>
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  langRow: { flexDirection: 'row', gap: 12, marginTop: 10, marginBottom: 12 },
  lang: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1, borderColor: '#E6E6E6', alignItems: 'center', justifyContent: 'center' },
  langOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
});
