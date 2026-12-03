import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { usePreview } from '../components/chat/MessageBubble';
import { Img, T, TitleBar } from '../components/ui/core';
import { useI18n } from '../i18n';
import { ChatIcon } from '../icons/ChatIcons';
import { useChat } from '../store/ChatStore';
import { colors, type } from '../theme';
import { clock, dayLabel } from '../utils/format';

/** Danh sách cuộc trò chuyện (Menu → Tin nhắn). */
export default function Messages() {
  const chat = useChat();
  const { t, lang } = useI18n();
  const preview = usePreview();
  const [q, setQ] = useState('');

  const list = useMemo(
    () => chat.conversations.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())),
    [chat.conversations, q],
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.chat.title} />
      <View style={st.search}>
        <ChatIcon name="search" size={20} color={colors.sub} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t.chat.searchPh}
          placeholderTextColor={colors.sub}
          allowFontScaling={false}
          style={st.searchInput}
        />
      </View>
      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 40 }}
        ItemSeparatorComponent={() => <View style={st.sep} />}
        ListEmptyComponent={<T style={{ textAlign: 'center', color: colors.sub, marginTop: 40 }}>{t.chat.emptyList}</T>}
        renderItem={({ item }) => {
          const last = chat.lastOf(item.id);
          const isToday = last && dayLabel(last.createdAt, lang) === dayLabel(new Date().toISOString(), lang);
          const typing = chat.typing[item.id];
          return (
            <Pressable
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: item.id } })}
              style={({ pressed }) => [st.row, pressed && { backgroundColor: '#F7F8FC' }]}
            >
              <View>
                <Img src={item.avatar} style={st.avatar} />
                {item.online && <View style={st.online} />}
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <View style={st.line}>
                  <T numberOfLines={1} style={[type.title3, { flex: 1 }]}>{item.name}</T>
                  {last && (
                    <T style={[type.subTitle2, { color: item.unread ? colors.primary : colors.sub }]}>
                      {isToday ? clock(last.createdAt, lang) : dayLabel(last.createdAt, lang)}
                    </T>
                  )}
                </View>
                <View style={[st.line, { marginTop: 3 }]}>
                  <T
                    numberOfLines={1}
                    style={[type.body3, { flex: 1, color: typing ? colors.food : item.unread ? colors.title : colors.sub }, !!item.unread && { fontFamily: type.title3.fontFamily }]}
                  >
                    {typing ? t.chat.typing : `${last?.from === 'me' ? `${t.chat.you}: ` : ''}${preview(last)}`}
                  </T>
                  {item.unread > 0 && (
                    <View style={st.badge}>
                      <T style={st.badgeText}>{item.unread}</T>
                    </View>
                  )}
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const st = StyleSheet.create({
  search: {
    height: 46,
    marginHorizontal: 24,
    marginTop: 12,
    borderRadius: 23,
    backgroundColor: '#F4F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  searchInput: { ...type.body3, flex: 1, height: '100%', marginLeft: 10, color: colors.title, outlineStyle: 'none' } as object,
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 12 },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  online: { position: 'absolute', right: 1, bottom: 2, width: 13, height: 13, borderRadius: 7, backgroundColor: colors.food, borderWidth: 2, borderColor: '#fff' },
  line: { flexDirection: 'row', alignItems: 'center' },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  badgeText: { ...type.subTitle2, fontSize: 11, color: '#fff' },
  sep: { height: 1, backgroundColor: '#F2F2F6', marginLeft: 90 },
});
