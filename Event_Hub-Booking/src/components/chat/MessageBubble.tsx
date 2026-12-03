import { Image } from 'expo-image';
import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useI18n } from '../../i18n';
import { ChatIcon } from '../../icons/ChatIcons';
import { colors, type } from '../../theme';
import { Message } from '../../types/models';
import { clock, duration, fileSize } from '../../utils/format';
import { T } from '../ui/core';
import { VoiceMessage } from './VoiceMessage';

const MAX_IMG = 220;

type Props = {
  m: Message;
  /** Tin liền kề cùng người gửi → bo góc gọn hơn */
  groupedWithNext: boolean;
  onLongPress: (m: Message) => void;
  onOpenImage: (uri: string) => void;
  onOpenFile: (m: Message) => void;
  onCallBack: (type: 'voice' | 'video') => void;
};

function BubbleBase({ m, groupedWithNext, onLongPress, onOpenImage, onOpenFile, onCallBack }: Props) {
  const { t, f, l, lang } = useI18n();
  const mine = m.from === 'me';

  // Nhật ký cuộc gọi hiển thị ở giữa
  if (m.kind === 'call') {
    const label = m.missed ? t.chat.callMissed : m.callType === 'video' ? t.chat.callVideo : t.chat.callVoice;
    return (
      <Pressable onPress={() => onCallBack(m.callType ?? 'voice')} style={st.callRow}>
        <View style={[st.callPill, m.missed && { backgroundColor: 'rgba(235,87,87,0.1)' }]}>
          <ChatIcon name={m.callType === 'video' ? 'video' : 'phone'} size={16} color={m.missed ? colors.red : colors.primary} />
          <T style={[type.subTitle1, { marginLeft: 8, color: m.missed ? colors.red : colors.title }]}>
            {m.missed ? label : f(t.chat.callDuration, { type: label, dur: duration(m.duration ?? 0) })}
          </T>
          <T style={[type.subTitle2, { marginLeft: 8, color: colors.sub }]}>{clock(m.createdAt, lang)}</T>
        </View>
      </Pressable>
    );
  }

  const isImage = m.kind === 'image' && m.uri;
  const ratio = m.width && m.height ? m.height / m.width : 0.75;
  const imgW = MAX_IMG;
  const imgH = Math.min(300, Math.max(120, imgW * ratio));

  return (
    <View style={[st.wrap, { justifyContent: mine ? 'flex-end' : 'flex-start', marginBottom: groupedWithNext ? 3 : 10 }]}>
      <Pressable
        onLongPress={() => onLongPress(m)}
        delayLongPress={300}
        onPress={() => {
          if (isImage) onOpenImage(m.uri!);
          else if (m.kind === 'file') onOpenFile(m);
        }}
        style={[
          st.bubble,
          mine ? st.mine : st.theirs,
          mine ? { borderBottomRightRadius: groupedWithNext ? 18 : 6 } : { borderBottomLeftRadius: groupedWithNext ? 18 : 6 },
          isImage && st.imageBubble,
        ]}
      >
        {m.replyTo && (
          <View style={[st.reply, { borderLeftColor: mine ? '#fff' : colors.primary, backgroundColor: mine ? 'rgba(255,255,255,0.15)' : 'rgba(86,105,255,0.08)' }]}>
            <T numberOfLines={2} style={[type.subTitle2, { color: mine ? '#fff' : colors.sub }]}>
              {m.replyTo.preview}
            </T>
          </View>
        )}

        {m.kind === 'text' && <T style={[type.body2, { lineHeight: 21, color: mine ? '#fff' : colors.title }]}>{l(m.text)}</T>}

        {isImage && <Image source={{ uri: m.uri }} style={{ width: imgW, height: imgH, borderRadius: 14 }} contentFit="cover" transition={150} />}

        {m.kind === 'file' && (
          <View style={st.file}>
            <View style={[st.fileIcon, { backgroundColor: mine ? 'rgba(255,255,255,0.22)' : 'rgba(86,105,255,0.12)' }]}>
              <ChatIcon name="file" size={22} color={mine ? '#fff' : colors.primary} />
            </View>
            <View style={{ flexShrink: 1, marginLeft: 10 }}>
              <T numberOfLines={2} style={[type.title3, { color: mine ? '#fff' : colors.title }]}>{m.fileName}</T>
              <T style={[type.subTitle2, { color: mine ? 'rgba(255,255,255,0.8)' : colors.sub }]}>
                {fileSize(m.fileSize)} • {t.chat.openFile}
              </T>
            </View>
          </View>
        )}

        {m.kind === 'voice' && m.uri && <VoiceMessage uri={m.uri} seconds={m.duration ?? 0} mine={mine} />}

        <View style={[st.meta, isImage && st.metaOnImage]}>
          <T style={[st.time, { color: mine || isImage ? 'rgba(255,255,255,0.85)' : colors.sub }]}>{clock(m.createdAt, lang)}</T>
          {mine && (
            <View style={{ marginLeft: 3 }}>
              <ChatIcon
                name={m.status === 'sending' || m.status === 'failed' ? 'check' : 'checks'}
                size={14}
                strokeWidth={2}
                color={m.status === 'failed' ? colors.red : m.status === 'seen' ? (isImage ? '#fff' : colors.cyan) : 'rgba(255,255,255,0.75)'}
              />
            </View>
          )}
        </View>
      </Pressable>
    </View>
  );
}

export const MessageBubble = memo(BubbleBase);

/** Chuỗi xem trước tin nhắn (danh sách hội thoại, trích dẫn trả lời). */
export function usePreview() {
  const { t, f, l } = useI18n();
  return (m?: Message) => {
    if (!m) return '';
    switch (m.kind) {
      case 'image':
        return t.chat.photo;
      case 'file':
        return f(t.chat.file, { name: m.fileName ?? '' });
      case 'voice':
        return f(t.chat.voice, { dur: duration(m.duration ?? 0) });
      case 'call':
        return m.missed ? t.chat.callMissed : m.callType === 'video' ? t.chat.callVideo : t.chat.callVoice;
      default:
        return l(m.text);
    }
  };
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', paddingHorizontal: 16 },
  bubble: { maxWidth: '78%', borderRadius: 18, paddingHorizontal: 14, paddingTop: 9, paddingBottom: 7 },
  mine: { backgroundColor: colors.primary },
  theirs: { backgroundColor: '#F2F3F8' },
  imageBubble: { padding: 3, paddingBottom: 3 },
  reply: { borderLeftWidth: 3, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 5, marginBottom: 6 },
  file: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2, maxWidth: 240 },
  fileIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: 3 },
  metaOnImage: { position: 'absolute', right: 10, bottom: 8, backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  time: { fontFamily: type.body3.fontFamily, fontSize: 10.5, lineHeight: 14 },
  callRow: { alignItems: 'center', marginVertical: 8 },
  callPill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(86,105,255,0.08)' },
});
