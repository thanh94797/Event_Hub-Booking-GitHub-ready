import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { toast } from '../components/ui/Toast';
import { PrimaryButton, T, TitleBar } from '../components/ui/core';
import { Icon, SvgName } from '../icons/Icon';
import { colors, type } from '../theme';
import { useI18n } from '../i18n';
import { CONTACT } from '../mocks/data';
import type { LText } from '../types/models';

const INFO: { icon: SvgName; title: LText; sub: 'emailSub' | 'phoneSub' | null; raw?: LText }[] = [
  { icon: 'menu_mail', title: CONTACT.email, sub: 'emailSub' },
  { icon: 'menu_message', title: CONTACT.phone, sub: 'phoneSub' },
  { icon: 'pin_primary', title: CONTACT.address, sub: null, raw: CONTACT.city },
];

export default function Contact() {
  const { t, l } = useI18n();
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.contact.title} />
      <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
        {INFO.map((i) => (
          <View key={i.icon} style={st.info}>
            <View style={st.icon}>
              <Icon name={i.icon} size={22} />
            </View>
            <View style={{ marginLeft: 14 }}>
              <T style={type.title3}>{l(i.title)}</T>
              <T style={{ color: colors.sub }}>{i.sub ? t.contact[i.sub] : l(i.raw)}</T>
            </View>
          </View>
        ))}
        <TextInput
          value={msg}
          onChangeText={(v) => {
            setMsg(v);
            if (err) setErr(null);
          }}
          multiline
          placeholder={t.contact.placeholder}
          placeholderTextColor={colors.sub}
          style={[st.area, !!err && { borderColor: colors.red }]}
        />
        {!!err && <T style={{ color: colors.red, marginTop: 4 }}>{err}</T>}
        <PrimaryButton
          label={t.common.send}
          style={{ marginTop: 24 }}
          onPress={() => {
            if (msg.trim().length < 10) return setErr(t.contact.errShort);
            setMsg('');
            toast(t.contact.thanks);
          }}
        />
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  info: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  icon: { width: 48, height: 48, borderRadius: 12, backgroundColor: 'rgba(86,105,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  area: { ...type.body3, height: 140, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 14, marginTop: 8, textAlignVertical: 'top', outlineStyle: 'none' } as object,
});
