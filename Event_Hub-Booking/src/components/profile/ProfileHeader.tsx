import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ImageSrc } from '../../types/models';
import { colors, type } from '../../theme';
import { Img, T } from '../ui/core';
import { useI18n } from '../../i18n';

/** Avatar 96 + tên (H4) + Following | Followers (cột 61px, vạch 32px #DDDDDD). */
export function ProfileHeader({ avatar, name, following, followers }: { avatar: ImageSrc; name: string; following: number; followers: number }) {
  const { t } = useI18n();
  const stat = (n: number, label: string) => (
    <View style={{ minWidth: 61, alignItems: 'center' }}>
      <T style={type.title2}>{n}</T>
      <T style={{ color: colors.sub }}>{label}</T>
    </View>
  );
  return (
    <View style={{ alignItems: 'center' }}>
      <Img src={avatar} style={st.avatar} contentPosition="top" />
      <T style={[type.h4, { marginTop: 20 }]}>{name}</T>
      <View style={st.stats}>
        {stat(following, t.common.followingCount)}
        <View style={st.divider} />
        {stat(followers, t.common.followers)}
      </View>
    </View>
  );
}

/** Đoạn văn có "Read More". */
export function ReadMore({ text, limit = 150 }: { text: string; limit?: number }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const long = text.length > limit;
  return (
    <T style={type.mainBody} onPress={long ? () => setOpen((o) => !o) : undefined}>
      {open || !long ? text : `${text.slice(0, limit).trim()} `}
      {long && <T style={[type.mainBody, { color: colors.primary }]}>{open ? ` ${t.common.showLess}` : t.common.readMore}</T>}
    </T>
  );
}

export function ProfileTabs({ tabs, value, onChange }: { tabs: string[]; value: number; onChange: (i: number) => void }) {
  // Vị trí theo Figma: ABOUT x26, EVENT x156, REVIEWS x282 — gạch chân 3px bo 12
  return (
    <View style={st.tabs}>
      {tabs.map((t, i) => {
        const on = value === i;
        return (
          <Pressable key={t} onPress={() => onChange(i)} style={st.tab} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <T style={[type.mainBody, { lineHeight: 21, textTransform: 'uppercase', color: on ? colors.primary : colors.sub }, on && i === 0 && { fontFamily: type.title3.fontFamily }]}>
              {t}
            </T>
            <View style={[st.underline, { opacity: on ? 1 : 0 }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#C4C4C4' },
  stats: { flexDirection: 'row', alignItems: 'center', marginTop: 9 },
  divider: { width: 1, height: 32, backgroundColor: '#DDDDDD', marginHorizontal: 23 },
  tabs: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 25 },
  tab: { alignItems: 'center' },
  underline: { width: '100%', minWidth: 58, height: 3, borderRadius: 12, backgroundColor: colors.primary, marginTop: 10 },
});
