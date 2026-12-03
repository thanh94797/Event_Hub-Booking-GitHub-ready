import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { api } from '../../services/api';
import { Friend } from '../../types/models';
import { Icon } from '../../icons/Icon';
import { colors, type } from '../../theme';
import { compact } from '../../utils/format';
import { BottomSheet } from './BottomSheet';
import { toast } from '../ui/Toast';
import { Img, PrimaryButton, T } from '../ui/core';
import { useI18n } from '../../i18n';

/**
 * Invite Friend v1: danh sách người dùng (từ server) có tìm kiếm và chọn nhiều.
 * Có eventId: gửi lời mời tham gia sự kiện (người nhận thấy trong Thông báo).
 */
export function InviteSheet({ visible, onClose, eventId }: { visible: boolean; onClose: () => void; eventId?: string }) {
  const { t, f, tk } = useI18n();
  const [q, setQ] = useState('');
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const list = useMemo(() => (friends ?? []).filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase())), [friends, q]);

  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) setSel(new Set());
  }

  useEffect(() => {
    if (!visible) return;
    api.users
      .list()
      .then(setFriends)
      .catch((e) => {
        setFriends([]);
        toast(tk(e instanceof Error ? e.message : 'errors.generic'), true);
      });
  }, [visible, tk]);

  const send = async () => {
    const n = sel.size;
    if (eventId) {
      setSending(true);
      try {
        await api.events.invite(eventId, [...sel]);
      } catch (e) {
        setSending(false);
        return toast(tk(e instanceof Error ? e.message : 'errors.generic'), true);
      }
      setSending(false);
    }
    onClose();
    toast(f(t.invite.sent, { n }));
  };

  const toggle = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <BottomSheet visible={visible} onClose={onClose} height={741}>
      <T style={[type.h4Medium, { marginLeft: 24, marginTop: 5 }]}>{t.invite.title}</T>
      <View style={st.search}>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t.invite.search}
          placeholderTextColor="rgba(129,147,174,0.7)"
          allowFontScaling={false}
          style={st.searchInput}
        />
        <Icon name="search_invite" size={20} />
      </View>
      <FlatList
        data={list}
        keyExtractor={(f) => f.id}
        contentContainerStyle={{ paddingTop: 31, paddingBottom: 110 }}
        renderItem={({ item }) => {
          const on = sel.has(item.id);
          return (
            <Pressable onPress={() => toggle(item.id)} style={st.row}>
              <Img src={item.avatar} style={st.avatar} />
              <View style={{ flex: 1, marginLeft: 11 }}>
                <T style={[type.mainBody, { fontFamily: type.title3.fontFamily, lineHeight: 21 }]}>{item.name}</T>
                <T style={[type.subTitle1, { color: colors.sub }]}>{f(t.invite.followers, { n: compact(item.followers) })}</T>
              </View>
              <Icon name={on ? 'check_on' : 'check_off'} size={20} />
            </Pressable>
          );
        }}
        ListEmptyComponent={
          friends === null ? <ActivityIndicator color={colors.primary} /> : <T style={{ textAlign: 'center', color: colors.sub }}>{t.invite.empty}</T>
        }
      />
      <View style={st.footer} pointerEvents="box-none">
        <PrimaryButton
          arrow
          label={sel.size ? f(t.invite.sendN, { n: sel.size }) : t.invite.send}
          disabled={!sel.size || sending}
          loading={sending}
          onPress={send}
        />
      </View>
    </BottomSheet>
  );
}

const st = StyleSheet.create({
  search: {
    height: 48.8,
    marginHorizontal: 24.6,
    marginTop: 7.6,
    borderRadius: 24.4,
    borderWidth: 1.24,
    borderColor: '#F0F0F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 21,
  },
  searchInput: { ...type.body3, flex: 1, height: '100%', outlineStyle: 'none' } as object,
  row: { height: 61, flexDirection: 'row', alignItems: 'center', paddingLeft: 24, paddingRight: 24 },
  avatar: { width: 45, height: 45, borderRadius: 22.5 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 27 },
});
