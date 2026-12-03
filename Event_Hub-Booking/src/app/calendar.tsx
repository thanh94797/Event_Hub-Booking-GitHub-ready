import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { MonthGrid, MonthHeader } from '../components/sheets/DatePicker';
import { EventRow } from '../components/event/EventCards';
import { T, TitleBar } from '../components/ui/core';
import { useApp } from '../store/AppStore';
import { colors } from '../theme';
import { useI18n } from '../i18n';

/** Lịch sự kiện theo tháng ("Modern Events Calendar Feature"). */
export default function Calendar() {
  const app = useApp();
  const { t } = useI18n();
  const now = new Date();
  const [month, setMonth] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [sel, setSel] = useState(now);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const dayEvents = app.events.filter((e) => same(new Date(e.start), sel));

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.calendar.title} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          <MonthHeader month={month} onChange={setMonth} />
          <MonthGrid month={month} selected={sel} onSelect={setSel} marked={(d) => app.events.some((e) => same(new Date(e.start), d))} />
        </View>
        <View style={{ height: 1, backgroundColor: colors.borderSoft, marginVertical: 12 }} />
        <View style={{ gap: 12 }}>
          {dayEvents.length ? (
            dayEvents.map((e) => <EventRow key={e.id} event={e} variant="list" />)
          ) : (
            <T style={{ textAlign: 'center', color: colors.sub, marginTop: 12 }}>{t.calendar.empty}</T>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
