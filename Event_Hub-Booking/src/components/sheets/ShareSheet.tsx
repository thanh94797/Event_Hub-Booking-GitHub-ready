import * as Clipboard from 'expo-clipboard';
import React from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { useI18n } from '../../i18n';
import { Icon, SvgName } from '../../icons/Icon';
import { colors, type } from '../../theme';
import { EventItem } from '../../types/models';
import { T } from '../ui/core';
import { toast } from '../ui/Toast';
import { BottomSheet } from './BottomSheet';

type Target = { icon: SvgName; key: 'copy' | 'message' | 'brand'; label: string };

const TARGETS: Target[] = [
  { icon: 'share_copy', key: 'copy', label: 'Copy Link' },
  { icon: 'share_whatsapp', key: 'brand', label: 'WhatsApp' },
  { icon: 'share_facebook', key: 'brand', label: 'Facebook' },
  { icon: 'share_messenger', key: 'brand', label: 'Messenger' },
  { icon: 'share_twitter', key: 'brand', label: 'Twitter' },
  { icon: 'share_instagram', key: 'brand', label: 'Instagram' },
  { icon: 'share_skype', key: 'brand', label: 'Skype' },
  { icon: 'share_message', key: 'message', label: 'Message' },
];

/** Share: lưới 4x2 icon 40x40 (vector gốc từ Figma) + nút HỦY. */
export function ShareSheet({ visible, onClose, event }: { visible: boolean; onClose: () => void; event: EventItem }) {
  const { t, f, l } = useI18n();
  const link = `https://eventhub.app/events/${event.id}`;

  const label = (x: Target) => (x.key === 'copy' ? t.share.copy : x.key === 'message' ? t.share.message : x.label);

  const pick = async (x: Target) => {
    onClose();
    if (x.key === 'copy') {
      await Clipboard.setStringAsync(link);
      toast(t.share.copied);
      return;
    }
    try {
      // Mở bảng chia sẻ của hệ điều hành (người dùng chọn đúng ứng dụng muốn gửi)
      await Share.share({ message: `${l(event.title)} — ${link}` });
    } catch {
      toast(f(t.share.sharedVia, { app: label(x) }));
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} ghost={false}>
      <T style={[type.h4Medium, { marginLeft: 24, marginTop: 5 }]}>{t.share.title}</T>
      <View style={st.grid}>
        {TARGETS.map((x) => (
          <Pressable key={x.icon} onPress={() => pick(x)} style={st.cell} accessibilityLabel={label(x)}>
            <Icon name={x.icon} size={40} />
            <T numberOfLines={1} style={st.label}>
              {label(x)}
            </T>
          </Pressable>
        ))}
      </View>
      <Pressable onPress={onClose} style={st.cancel}>
        <T style={[type.button, { color: '#484646' }]}>{t.share.cancel}</T>
      </Pressable>
    </BottomSheet>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 22, marginTop: 20 },
  cell: { width: '25%', alignItems: 'center', height: 89 },
  label: { ...type.body3, fontSize: 13, color: colors.paragraph, marginTop: 9 },
  cancel: { width: 271, height: 58, borderRadius: 15, alignSelf: 'center', backgroundColor: '#EEEEEF', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
});
