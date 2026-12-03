import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { colors, type } from '../../theme';
import { T } from './core';

/** Hộp thoại xác nhận (không dùng Alert gốc để hiển thị giống nhau trên mọi nền tảng). */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  danger,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <Pressable style={st.overlay} onPress={onCancel}>
        <Pressable style={st.box} onPress={() => {}}>
          <T style={type.title1}>{title}</T>
          <T style={[type.body2, { color: colors.sub, marginTop: 6 }]}>{message}</T>
          <View style={st.row}>
            <Pressable onPress={onCancel} style={[st.btn, st.cancel]}>
              <T style={[type.body2, { color: colors.sub }]}>{cancelLabel}</T>
            </Pressable>
            <Pressable onPress={onConfirm} style={[st.btn, { backgroundColor: danger ? colors.red : colors.primary }]}>
              <T style={[type.body2, { color: '#fff' }]}>{confirmLabel}</T>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(6, 5, 24, 0.5)', alignItems: 'center', justifyContent: 'center', padding: 32 },
  box: { width: '100%', maxWidth: 327, backgroundColor: '#fff', borderRadius: 18, padding: 24 },
  row: { flexDirection: 'row', gap: 12, marginTop: 24 },
  btn: { flex: 1, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cancel: { borderWidth: 1, borderColor: colors.borderSoft },
});
