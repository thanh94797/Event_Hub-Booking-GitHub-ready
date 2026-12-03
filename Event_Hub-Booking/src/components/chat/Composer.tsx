import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useI18n } from '../../i18n';
import { ChatIcon } from '../../icons/ChatIcons';
import { colors, type } from '../../theme';
import { duration } from '../../utils/format';
import { T } from '../ui/core';
import { toast } from '../ui/Toast';

type Props = {
  onSendText: (text: string) => void;
  /** Báo đang soạn / ngừng soạn (gửi tín hiệu "đang soạn tin…" cho người kia) */
  onTyping?: (typing: boolean) => void;
  onSendVoice: (uri: string, seconds: number) => void;
  onAttach: () => void;
  replyName?: string;
  replyPreview?: string;
  onCancelReply?: () => void;
  bottomInset: number;
};

/** Ô soạn tin: đính kèm, văn bản, ghi âm tin nhắn thoại, trả lời trích dẫn. */
export function Composer({ onSendText, onTyping, onSendVoice, onAttach, replyName, replyPreview, onCancelReply, bottomInset }: Props) {
  const { t, f } = useI18n();
  const [text, setText] = useState('');
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const rec = useAudioRecorderState(recorder, 200);
  const [recording, setRecording] = useState(false);

  const tap = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const send = () => {
    const v = text.trim();
    if (!v) return;
    tap();
    onSendText(v);
    setText('');
    onTyping?.(false);
  };

  const change = (v: string) => {
    if (!!v.trim() !== !!text.trim()) onTyping?.(!!v.trim());
    setText(v);
  };

  const startRecording = async () => {
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) return toast(t.chat.micDenied, true);
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecording(true);
      tap();
    } catch {
      toast(t.chat.micDenied, true);
    }
  };

  const stopRecording = async (keep: boolean) => {
    const seconds = Math.round((rec.durationMillis ?? 0) / 1000);
    try {
      await recorder.stop();
    } finally {
      setRecording(false);
      setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    }
    if (keep && recorder.uri && seconds >= 1) {
      tap();
      onSendVoice(recorder.uri, seconds);
    }
  };

  return (
    <View style={[st.wrap, { paddingBottom: Math.max(bottomInset, 10) }]}>
      {!!replyPreview && (
        <View style={st.replyBar}>
          <ChatIcon name="reply" size={18} color={colors.primary} />
          <View style={{ flex: 1, marginLeft: 8 }}>
            <T style={[type.subTitle2, { color: colors.primary }]}>{f(t.chat.replyingTo, { name: replyName ?? '' })}</T>
            <T numberOfLines={1} style={[type.subTitle1, { color: colors.sub }]}>{replyPreview}</T>
          </View>
          <Pressable hitSlop={10} onPress={onCancelReply} accessibilityLabel={t.common.cancel}>
            <ChatIcon name="close" size={18} color={colors.sub} />
          </Pressable>
        </View>
      )}

      {recording ? (
        <View style={st.row}>
          <Pressable onPress={() => stopRecording(false)} style={st.iconBtn} accessibilityLabel={t.chat.holdToCancel}>
            <ChatIcon name="trash" size={22} color={colors.red} />
          </Pressable>
          <View style={st.recBox}>
            <View style={st.recDot} />
            <T style={[type.title3, { marginLeft: 8 }]}>{duration((rec.durationMillis ?? 0) / 1000)}</T>
            <T numberOfLines={1} style={[type.subTitle1, { color: colors.sub, marginLeft: 10, flex: 1 }]}>{t.chat.recording}</T>
          </View>
          <Pressable onPress={() => stopRecording(true)} style={st.sendBtn} accessibilityLabel={t.common.send}>
            <ChatIcon name="stop" size={18} color="#fff" />
          </Pressable>
        </View>
      ) : (
        <View style={st.row}>
          <Pressable onPress={onAttach} style={st.iconBtn} accessibilityLabel={t.chat.attachTitle}>
            <ChatIcon name="attach" size={23} color={colors.primary} />
          </Pressable>
          <View style={st.inputBox}>
            <TextInput
              value={text}
              onChangeText={change}
              placeholder={t.chat.inputPh}
              placeholderTextColor={colors.sub}
              multiline
              allowFontScaling={false}
              style={st.input}
            />
          </View>
          {text.trim() ? (
            <Pressable onPress={send} style={st.sendBtn} accessibilityLabel={t.common.send}>
              <ChatIcon name="send" size={20} color="#fff" />
            </Pressable>
          ) : (
            <Pressable onPress={startRecording} style={st.sendBtn} accessibilityLabel={t.chat.recordHint}>
              <ChatIcon name="mic" size={21} color="#fff" />
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#F0F0F5', paddingTop: 8, paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  iconBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  inputBox: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, backgroundColor: '#F2F3F8', paddingHorizontal: 16, justifyContent: 'center', marginHorizontal: 6 },
  input: { ...type.body2, lineHeight: 20, color: colors.title, paddingTop: 10, paddingBottom: 10, outlineStyle: 'none' } as object,
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 6px 16px rgba(86,105,255,0.3)' },
  recBox: { flex: 1, height: 44, borderRadius: 22, backgroundColor: '#FFF1F1', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, marginHorizontal: 6 },
  recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.red },
  replyBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingBottom: 8 },
});
