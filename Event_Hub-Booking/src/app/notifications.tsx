import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';

import { IconButton, Img, T, TitleBar } from '../components/ui/core';
import { toast } from '../components/ui/Toast';
import { useI18n } from '../i18n';
import { Icon } from '../icons/Icon';
import { useApp } from '../store/AppStore';
import { colors, type } from '../theme';
import { AppNotification } from '../types/models';
import { timeAgo } from '../utils/format';
import { useInsets } from '../utils/layout';

function Row({ n }: { n: AppNotification }) {
  const app = useApp();
  const { t, f, l, lang } = useI18n();
  const message = f(t.notif[n.kind], { event: l(n.eventTitle) });
  return (
    <View style={st.row}>
      <Img src={n.avatar} style={st.avatar} />
      <View style={{ flex: 1, marginLeft: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <T style={st.text}>
            <T style={[st.text, { fontFamily: type.title3.fontFamily }]}>{n.name}</T> {message}
          </T>
          <T style={st.time}>{timeAgo(n.time, lang)}</T>
        </View>
        {n.kind === 'invite' && n.status === 'pending' && (
          <View style={st.actions}>
            <Pressable onPress={() => app.respondInvite(n.id, false)} style={[st.btn, st.reject]}>
              <T style={{ color: colors.sub }}>{t.notif.reject}</T>
            </Pressable>
            <Pressable
              onPress={() => {
                app.respondInvite(n.id, true);
                toast(t.notif.acceptedToast);
              }}
              style={[st.btn, { backgroundColor: colors.primary }]}
            >
              <T style={{ color: '#fff' }}>{t.notif.accept}</T>
            </Pressable>
          </View>
        )}
        {n.kind === 'invite' && n.status !== 'pending' && (
          <T style={[type.subTitle2, { marginTop: 6, color: n.status === 'accepted' ? colors.food : colors.sub }]}>
            {n.status === 'accepted' ? t.notif.accepted : t.notif.rejected}
          </T>
        )}
      </View>
    </View>
  );
}

/** Notification / Empty Notification */
export default function Notifications() {
  const app = useApp();
  const { t } = useI18n();
  const insets = useInsets();
  const [menu, setMenu] = useState(false);
  const list = app.notifications;

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.notif.title} right={<IconButton name="more_v" label={t.notif.options} onPress={() => setMenu((m) => !m)} />} />
      {list.length === 0 ? (
        <View style={{ alignItems: 'center', marginTop: 165 }}>
          <Icon name="empty_notif" width={162} />
          <T style={[type.title1, { fontFamily: type.mainBody.fontFamily, marginTop: 38 }]}>{t.notif.emptyTitle}</T>
          <T style={[type.mainBody, { lineHeight: 28, color: colors.sub, textAlign: 'center', width: 320, marginTop: 7 }]}>
            {t.notif.emptyDesc}
          </T>
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ paddingTop: 32, paddingBottom: 40, gap: 17 }}
          renderItem={({ item }) => (
            <Pressable onLongPress={() => app.removeNotification(item.id)} delayLongPress={500}>
              <Row n={item} />
            </Pressable>
          )}
        />
      )}

      {menu && (
        <>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setMenu(false)} />
          <View style={[st.menu, { top: insets.top + 44 }]}>
            {list.length > 0 && (
              <Pressable
                style={st.menuItem}
                onPress={() => {
                  app.clearNotifications();
                  setMenu(false);
                }}
              >
                <T>{t.notif.clearAll}</T>
              </Pressable>
            )}
            <Pressable
              style={st.menuItem}
              onPress={() => {
                app.restoreNotifications();
                setMenu(false);
              }}
            >
              <T>{t.notif.reload}</T>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 24 },
  avatar: { width: 45, height: 45, borderRadius: 22.5 },
  text: { fontFamily: type.body3.fontFamily, fontSize: 14, lineHeight: 18, color: colors.dark, flex: 1 },
  time: { ...type.subTitle2, color: colors.paragraph, marginLeft: 10, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 13, marginTop: 8 },
  btn: { width: 95, height: 36, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  reject: { borderWidth: 1, borderColor: colors.borderSoft },
  menu: { position: 'absolute', right: 24, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 6, boxShadow: '0px 10px 35px rgba(87, 92, 138, 0.18)' },
  menuItem: { paddingHorizontal: 16, paddingVertical: 10 },
});
