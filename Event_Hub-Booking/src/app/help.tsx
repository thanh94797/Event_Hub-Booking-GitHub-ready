import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { T, TitleBar } from '../components/ui/core';
import { useI18n } from '../i18n';
import { Icon } from '../icons/Icon';
import { colors, type } from '../theme';

export default function Help() {
  const { t } = useI18n();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.help.title} />
      <ScrollView contentContainerStyle={{ padding: 24 }}>
        {t.help.faqs.map(([q, a], i) => (
          <Pressable key={q} onPress={() => setOpen(open === i ? null : i)} style={st.item}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T style={[type.title3, { flex: 1 }]}>{q}</T>
              <View style={{ transform: [{ rotate: open === i ? '90deg' : '0deg' }] }}>
                <Icon name="chevron_right_primary" size={10} />
              </View>
            </View>
            {open === i && <T style={[type.body3, { color: colors.sub, marginTop: 8 }]}>{a}</T>}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  item: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
});
