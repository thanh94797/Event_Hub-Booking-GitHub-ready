import React from 'react';
import { FlatList, View } from 'react-native';

import { EventRow } from '../components/event/EventCards';
import { EmptyState, TitleBar } from '../components/ui/core';
import { Icon } from '../icons/Icon';
import { useApp } from '../store/AppStore';
import { useI18n } from '../i18n';

export default function Bookmarks() {
  const app = useApp();
  const { t } = useI18n();
  const list = app.events.filter((e) => app.bookmarks.includes(e.id));
  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.bookmarks.title} />
      <FlatList
        data={list}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ paddingTop: 20, paddingBottom: 40, gap: 12 }}
        renderItem={({ item }) => <EventRow event={item} variant="list" />}
        ListEmptyComponent={
          <EmptyState
            style={{ marginTop: 80 }}
            art={<Icon name="empty_events" size={202} />}
            title={t.bookmarks.emptyTitle}
            description={t.bookmarks.emptyDesc}
          />
        }
      />
    </View>
  );
}
