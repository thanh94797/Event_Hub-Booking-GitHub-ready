import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { EventRow } from '../../components/event/EventCards';
import { ProfileHeader, ProfileTabs, ReadMore } from '../../components/profile/ProfileHeader';
import { toast } from '../../components/ui/Toast';
import { IconButton, Img, T, TitleBar } from '../../components/ui/core';
import { api } from '../../services/api';
import { EventItem, Organizer, Review } from '../../types/models';
import { Icon } from '../../icons/Icon';
import { useApp } from '../../store/AppStore';
import { colors, type } from '../../theme';
import { useI18n } from '../../i18n';
import { useChat } from '../../store/ChatStore';
import { dayLabel } from '../../utils/format';

/** Organizer Profile: About / Event / Review. */
export default function OrganizerProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const chat = useChat();
  const { t, l, lang, tk } = useI18n();
  const [org, setOrg] = useState<Organizer | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [tab, setTab] = useState(0);
  const [opening, setOpening] = useState(false);
  const following = app.isFollowing(String(id));

  useEffect(() => {
    let alive = true;
    Promise.all([api.users.get(String(id)), api.users.events(String(id)), api.users.reviews(String(id))])
      .then(([o, e, r]) => {
        if (!alive) return;
        setOrg(o);
        setEvents(e);
        setReviews(r);
      })
      .catch((err) => alive && toast(tk(err instanceof Error ? err.message : 'errors.generic'), true));
    return () => {
      alive = false;
    };
  }, [id, tk]);

  const follow = async () => {
    const updated = await app.toggleFollow(String(id));
    if (updated) setOrg(updated);
  };

  const message = async () => {
    if (!org || opening) return;
    setOpening(true);
    try {
      const cid = await chat.openWith(org.id);
      router.push({ pathname: '/chat/[id]', params: { id: cid } });
    } catch (err) {
      toast(tk(err instanceof Error ? err.message : 'errors.generic'), true);
    } finally {
      setOpening(false);
    }
  };

  if (!org) {
    return (
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <TitleBar />
        <ActivityIndicator color={colors.primary} style={{ marginTop: 80 }} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar right={<IconButton name="more_v" label={t.common.more} onPress={() => toast(t.profile.reported)} />} />
      <ScrollView contentContainerStyle={{ paddingTop: 25, paddingBottom: 40 }} stickyHeaderIndices={[2]} showsVerticalScrollIndicator={false}>
        <ProfileHeader avatar={org.avatar} name={org.name} following={org.following} followers={org.followers} />

        <View style={st.actions}>
          <Pressable onPress={follow} style={[st.btn, { backgroundColor: colors.primary }]}>
            <Icon name="user_plus_white" size={24} />
            <T style={[type.mainBody, { color: '#fff', marginLeft: 12 }]}>{following ? t.common.following : t.common.follow}</T>
          </Pressable>
          <Pressable onPress={message} disabled={opening} style={[st.btn, st.outline, opening && { opacity: 0.6 }]}>
            <Icon name="message_primary" size={24} />
            <T style={[type.mainBody, { color: colors.primary, marginLeft: 12 }]}>{t.profile.messages}</T>
          </Pressable>
        </View>

        <View style={{ backgroundColor: '#fff', paddingTop: 30 }}>
          <ProfileTabs tabs={[t.profile.tabAbout, t.profile.tabEvent, t.profile.tabReviews]} value={tab} onChange={setTab} />
        </View>

        {tab === 0 && (
          <View style={{ paddingHorizontal: 26, marginTop: 20 }}>
            <ReadMore text={l(org.about)} />
          </View>
        )}
        {tab === 1 && (
          <View style={{ marginTop: 20, gap: 16 }}>
            {events.length ? (
              events.map((e) => <EventRow key={e.id} event={e} variant="search" />)
            ) : (
              <T style={{ textAlign: 'center', color: colors.sub }}>{t.profile.noEvents}</T>
            )}
          </View>
        )}
        {tab === 2 && (
          <View style={{ marginTop: 24, paddingHorizontal: 24, gap: 15 }}>
            {!reviews.length && <T style={{ textAlign: 'center', color: colors.sub }}>{t.profile.noReviews}</T>}
            {reviews.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row' }}>
                <Img src={r.avatar} style={st.revAvatar} />
                <View style={{ flex: 1, marginLeft: 17 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <T style={[type.title1, { fontFamily: type.mainBody.fontFamily, color: '#000' }]}>{r.name}</T>
                    <T style={[type.body2, { color: '#ADAFBB' }]}>{dayLabel(r.date, lang)}</T>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 5.5 }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Icon key={n} name="star" size={14.5} replace={n <= r.rating ? undefined : { '#FBBE47': '#E2E2E2' }} />
                    ))}
                  </View>
                  <T style={[type.body2, { marginTop: 10 }]}>{l(r.content)}</T>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'center', gap: 17, marginTop: 21 },
  btn: { width: 154, height: 50, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.5, borderColor: colors.primary },
  revAvatar: { width: 34, height: 34, borderRadius: 17, marginTop: 6 },
});
