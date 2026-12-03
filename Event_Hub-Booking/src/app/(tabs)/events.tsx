import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';

import { ConfirmDialog } from '../../components/ui/Dialog';
import { EventRow } from '../../components/event/EventCards';
import { SegmentTabs } from '../../components/ui/SegmentTabs';
import { toast } from '../../components/ui/Toast';
import { EmptyState, IconButton, PrimaryButton, T, TitleBar } from '../../components/ui/core';
import { Icon } from '../../icons/Icon';
import { useApp } from '../../store/AppStore';
import { colors, type } from '../../theme';
import { price } from '../../utils/format';
import { useI18n } from '../../i18n';

/** Tab "Events": vé đã đặt, chia UPCOMING / PAST EVENTS (Figma: Empty Events). */
export default function MyEvents() {
  const app = useApp();
  const { t, f, tk } = useI18n();
  const [tab, setTab] = useState(0);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const now = new Date();

  const tickets = app.tickets
    .map((t) => ({ t, e: app.byId(t.eventId)! }))
    .filter((x) => x.e && (tab === 0 ? new Date(x.e.end) >= now : new Date(x.e.end) < now))
    .sort((a, b) => a.e.start.localeCompare(b.e.start));

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <StatusBar style="dark" />
      <TitleBar
        title={t.myEvents.title}
        onBack={() => router.navigate('/(tabs)')}
        right={<IconButton name="more_v" label={t.myEvents.allEvents} onPress={() => router.push('/events-all')} />}
      />
      <View style={{ marginTop: 16 }}>
        <SegmentTabs tabs={[t.myEvents.upcoming, t.myEvents.past]} value={tab} onChange={setTab} />
      </View>

      {tickets.length === 0 ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: 120 }}>
          <EmptyState
            style={{ marginTop: 98 }}
            art={<Icon name="empty_events" size={202} />}
            title={tab === 0 ? t.myEvents.emptyUpcoming : t.myEvents.emptyPast}
            description={t.myEvents.emptyDesc}
          />
          <View style={{ flex: 1, minHeight: 24 }} />
          <PrimaryButton label={t.myEvents.explore} onPress={() => router.push('/events-all')} />
        </ScrollView>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(x) => x.t.id}
          contentContainerStyle={{ paddingTop: 24, paddingBottom: 140, gap: 6 }}
          renderItem={({ item }) => (
            <View>
              <EventRow
                event={item.e}
                variant="list"
                right={
                  tab === 0 ? (
                    <Pressable hitSlop={10} onPress={() => setCancelId(item.t.id)} accessibilityLabel={t.myEvents.cancelTitle}>
                      <T style={{ color: colors.sub, fontSize: 18 }}>✕</T>
                    </Pressable>
                  ) : undefined
                }
              />
              <T style={[type.subTitle2, { color: colors.sub, marginLeft: 36, marginTop: 6, marginBottom: 6 }]}>
                🎫 {f(t.myEvents.ticketLine, { qty: item.t.quantity, total: price(item.t.total), id: item.t.code ?? item.t.id })}
              </T>
            </View>
          )}
        />
      )}

      <ConfirmDialog
        visible={!!cancelId}
        title={t.myEvents.cancelTitle}
        message={t.myEvents.cancelMsg}
        confirmLabel={t.myEvents.cancelYes}
        cancelLabel={t.myEvents.cancelNo}
        danger
        onCancel={() => setCancelId(null)}
        onConfirm={async () => {
          const id = cancelId!;
          setCancelId(null);
          const r = await app.cancelTicket(id);
          if (r.ok) toast(t.myEvents.cancelled);
          else toast(tk(r.message!, r.params), true);
        }}
      />
    </View>
  );
}
