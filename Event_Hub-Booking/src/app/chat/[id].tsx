import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, FlatList, Linking, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Composer } from '../../components/chat/Composer';
import { MessageBubble, usePreview } from '../../components/chat/MessageBubble';
import { TypingIndicator } from '../../components/chat/TypingIndicator';
import { BottomSheet } from '../../components/sheets/BottomSheet';
import { Img, T } from '../../components/ui/core';
import { toast } from '../../components/ui/Toast';
import { useI18n } from '../../i18n';
import { ChatIcon, ChatIconName } from '../../icons/ChatIcons';
import { Icon } from '../../icons/Icon';
import { useChat } from '../../store/ChatStore';
import { colors, type } from '../../theme';
import { Message } from '../../types/models';
import { dayLabel, timeAgo } from '../../utils/format';
import { useKeyboardHeight } from '../../utils/keyboard';
import { useInsets } from '../../utils/layout';

type Row = { kind: 'msg'; m: Message; grouped: boolean } | { kind: 'day'; label: string; key: string };

export default function ChatRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cid = String(id);
  const chat = useChat();
  const { t, f, l, lang } = useI18n();
  const insets = useInsets();
  const keyboard = useKeyboardHeight();
  const preview = usePreview();
  const conv = chat.byId(cid);
  const messages = chat.messagesOf(cid);
  const typing = chat.typing[cid];

  const [attachOpen, setAttachOpen] = useState(false);
  const [action, setAction] = useState<Message | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [viewer, setViewer] = useState<string | null>(null);

  // Đánh dấu đã đọc khi mở / khi có tin mới
  // Tải tin nhắn từ server khi mở; đánh dấu đã đọc khi mở / khi có tin mới của người kia
  const { markRead, load, setComposing } = chat;
  useEffect(() => {
    load(cid);
    return () => setComposing(cid, false);
  }, [cid, load, setComposing]);
  const lastIncoming = useMemo(() => [...messages].reverse().find((m) => m.from !== 'me')?.id, [messages]);
  useEffect(() => {
    markRead(cid);
  }, [cid, lastIncoming, markRead]);

  // Danh sách đảo ngược (tin mới nhất ở dưới) có vạch chia theo ngày
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      const next = messages[i + 1];
      out.push({ kind: 'msg', m, grouped: !!next && next.from === m.from && next.kind !== 'call' && m.kind !== 'call' });
      const prev = messages[i - 1];
      const label = dayLabel(m.createdAt, lang);
      if (!prev || dayLabel(prev.createdAt, lang) !== label) out.push({ kind: 'day', label, key: `d-${m.id}` });
    }
    return out;
  }, [messages, lang]);

  const reply = replyTo ? { id: replyTo.id, from: replyTo.from, preview: preview(replyTo) } : undefined;
  const sendBody = (body: Omit<Message, 'id' | 'conversationId' | 'from' | 'createdAt' | 'status'>) => {
    chat.send(cid, { ...body, replyTo: reply });
    setReplyTo(null);
  };

  const pickImage = async (camera: boolean) => {
    setAttachOpen(false);
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return toast(camera ? t.chat.cameraDenied : t.chat.photoDenied, true);
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled) return;
    const a = res.assets[0];
    sendBody({ kind: 'image', uri: a.uri, width: a.width, height: a.height, fileName: a.fileName ?? undefined, fileSize: a.fileSize });
  };

  const pickFile = async () => {
    setAttachOpen(false);
    const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (res.canceled) return;
    const a = res.assets[0];
    sendBody({ kind: 'file', uri: a.uri, fileName: a.name, fileSize: a.size, mimeType: a.mimeType });
  };

  const openFile = useCallback(async (m: Message) => {
    if (!m.uri) return;
    // Tệp trên server: mở bằng trình duyệt / ứng dụng mặc định. Tệp cục bộ (vừa gửi): chia sẻ sang ứng dụng khác.
    const remote = /^https?:\/\//.test(m.uri);
    if (!remote && Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
      await Sharing.shareAsync(m.uri, { mimeType: m.mimeType, dialogTitle: m.fileName });
    } else {
      Linking.openURL(m.uri).catch(() => {});
    }
  }, []);

  const call = useCallback((kind: 'voice' | 'video') => router.push({ pathname: '/call/[id]', params: { id: cid, type: kind } }), [cid]);

  if (!conv) {
    return (
      <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top + 40, alignItems: 'center' }}>
        <T>{t.chat.emptyList}</T>
      </View>
    );
  }

  const status = typing ? t.chat.typing : conv.online ? t.chat.online : f(t.chat.lastSeen, { time: timeAgo(conv.lastSeen ?? '', lang) });

  const ATTACH: { icon: ChatIconName; label: string; color: string; onPress: () => void }[] = [
    { icon: 'image', label: t.chat.attachPhoto, color: '#29D697', onPress: () => pickImage(false) },
    { icon: 'camera', label: t.chat.attachCamera, color: colors.primary, onPress: () => pickImage(true) },
    { icon: 'file', label: t.chat.attachFile, color: '#F59762', onPress: pickFile },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      {/* Header */}
      <View style={[st.header, { paddingTop: insets.top }]}>
        <Pressable hitSlop={10} onPress={() => router.back()} accessibilityLabel={t.common.back}>
          <Icon name="back" size={24} />
        </Pressable>
        <View style={{ marginLeft: 12 }}>
          <Img src={conv.avatar} style={st.avatar} />
          {conv.online && <View style={st.onlineDot} />}
        </View>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <T numberOfLines={1} style={type.title3}>{conv.name}</T>
          <T numberOfLines={1} style={[type.subTitle2, { color: typing || conv.online ? colors.food : colors.sub }]}>{status}</T>
        </View>
        <Pressable hitSlop={8} onPress={() => call('voice')} style={st.headerBtn} accessibilityLabel={t.chat.voiceCall}>
          <ChatIcon name="phone" size={22} color={colors.primary} />
        </Pressable>
        <Pressable hitSlop={8} onPress={() => call('video')} style={st.headerBtn} accessibilityLabel={t.chat.videoCall}>
          <ChatIcon name="video" size={24} color={colors.primary} />
        </Pressable>
      </View>

      {/* Đẩy danh sách + ô nhập lên đúng bằng chiều cao bàn phím (giống Messenger) */}
      <Animated.View style={{ flex: 1, paddingBottom: keyboard.height }}>
        <FlatList
          inverted
          data={rows}
          keyExtractor={(r) => (r.kind === 'msg' ? r.m.id : r.key)}
          contentContainerStyle={{ paddingTop: 12, paddingBottom: 8 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          removeClippedSubviews={Platform.OS === 'android'}
          initialNumToRender={20}
          windowSize={11}
          ListHeaderComponent={typing ? <TypingIndicator /> : undefined}
          renderItem={({ item }) =>
            item.kind === 'day' ? (
              <View style={st.day}>
                <T style={[type.subTitle2, { color: colors.sub }]}>{item.label}</T>
              </View>
            ) : (
              <MessageBubble
                m={item.m}
                groupedWithNext={item.grouped}
                onLongPress={setAction}
                onOpenImage={setViewer}
                onOpenFile={openFile}
                onCallBack={call}
              />
            )
          }
        />
        <Composer
          bottomInset={keyboard.visible ? 0 : insets.bottom}
          onAttach={() => setAttachOpen(true)}
          onSendText={(text) => sendBody({ kind: 'text', text })}
          onTyping={(on) => setComposing(cid, on)}
          onSendVoice={(uri, seconds) => sendBody({ kind: 'voice', uri, duration: seconds })}
          replyName={replyTo ? (replyTo.from === 'me' ? t.chat.you : conv.name) : undefined}
          replyPreview={replyTo ? preview(replyTo) : undefined}
          onCancelReply={() => setReplyTo(null)}
        />
      </Animated.View>

      {/* Đính kèm */}
      <BottomSheet visible={attachOpen} onClose={() => setAttachOpen(false)} ghost={false}>
        <T style={[type.h4Medium, { marginLeft: 24, marginBottom: 12 }]}>{t.chat.attachTitle}</T>
        <View style={st.attachRow}>
          {ATTACH.map((a) => (
            <Pressable key={a.icon} onPress={a.onPress} style={st.attachItem}>
              <View style={[st.attachIcon, { backgroundColor: a.color }]}>
                <ChatIcon name={a.icon} size={26} color="#fff" />
              </View>
              <T style={[type.subTitle1, { marginTop: 8, textAlign: 'center' }]}>{a.label}</T>
            </Pressable>
          ))}
        </View>
      </BottomSheet>

      {/* Thao tác với tin nhắn */}
      <BottomSheet visible={!!action} onClose={() => setAction(null)} ghost={false}>
        {action && (
          <View style={{ paddingHorizontal: 12 }}>
            <View style={st.actionPreview}>
              <T numberOfLines={2} style={{ color: colors.sub }}>{preview(action)}</T>
            </View>
            {(
              [
                { icon: 'reply', label: t.chat.reply, run: () => setReplyTo(action) },
                ...(action.kind === 'text'
                  ? [{ icon: 'copy', label: t.chat.copy, run: async () => { await Clipboard.setStringAsync(l(action.text)); toast(t.chat.copied); } }]
                  : []),
                { icon: 'trash', label: t.chat.delete, run: () => chat.remove(action.id), danger: true },
              ] as { icon: ChatIconName; label: string; run: () => void; danger?: boolean }[]
            ).map((a) => (
              <Pressable
                key={a.label}
                onPress={() => {
                  setAction(null);
                  a.run();
                }}
                style={st.actionItem}
              >
                <ChatIcon name={a.icon} size={22} color={a.danger ? colors.red : colors.title} />
                <T style={[type.mainBody, { marginLeft: 14, color: a.danger ? colors.red : colors.title }]}>{a.label}</T>
              </Pressable>
            ))}
          </View>
        )}
      </BottomSheet>

      {/* Xem ảnh toàn màn hình */}
      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <Pressable style={st.viewer} onPress={() => setViewer(null)}>
          {viewer && <Image source={{ uri: viewer }} style={StyleSheet.absoluteFill} contentFit="contain" />}
          <View style={[st.viewerClose, { top: insets.top + 8 }]}>
            <ChatIcon name="close" size={26} color="#fff" />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const st = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F5',
  },
  avatar: { width: 42, height: 42, borderRadius: 21 },
  onlineDot: { position: 'absolute', right: 0, bottom: 1, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.food, borderWidth: 2, borderColor: '#fff' },
  headerBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(86,105,255,0.08)', alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  day: { alignSelf: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, backgroundColor: '#F4F5F9', marginVertical: 10 },
  attachRow: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 16, paddingBottom: 12 },
  attachItem: { alignItems: 'center', width: 96 },
  attachIcon: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  actionPreview: { marginHorizontal: 12, marginBottom: 8, padding: 12, borderRadius: 12, backgroundColor: '#F4F5F9' },
  actionItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 14 },
  viewer: { flex: 1, backgroundColor: '#000' },
  viewerClose: { position: 'absolute', right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
});
