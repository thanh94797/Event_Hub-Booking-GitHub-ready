import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EventItem, Ticket } from '../../types/models';
import { useApp } from '../../store/AppStore';
import { colors, type } from '../../theme';
import { price, shortDateTime } from '../../utils/format';
import { BottomSheet } from './BottomSheet';
import { Img, PrimaryButton, T } from '../ui/core';
import { toast } from '../ui/Toast';
import { useI18n } from '../../i18n';

/** Chọn số lượng vé → xác nhận → hiển thị vé đã đặt. */
export function BookingSheet({ visible, onClose, event }: { visible: boolean; onClose: () => void; event: EventItem }) {
  const app = useApp();
  const { t, f, l, lang, tk } = useI18n();
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [ticket, setTicket] = useState<Ticket | null>(null);

  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setQty(1);
      setTicket(null);
    }
  }

  const confirm = async () => {
    setLoading(true);
    const r = await app.bookTicket(event, qty);
    setLoading(false);
    if (r.ok && r.ticket) setTicket(r.ticket);
    else toast(tk(r.message ?? 'errors.generic', r.params), true);
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} ghost={false}>
      {ticket ? (
        <View style={{ alignItems: 'center', paddingHorizontal: 24 }}>
          <View style={st.check}>
            <T style={{ fontSize: 44, lineHeight: 52, color: colors.food }}>✓</T>
          </View>
          <T style={[type.h4Medium, { marginTop: 16 }]}>{t.booking.success}</T>
          <T style={[type.body3, { color: colors.sub, textAlign: 'center', marginTop: 6 }]}>
            {f(t.booking.ticketInfo, { id: ticket.code ?? ticket.id, qty: ticket.quantity, total: price(ticket.total) })}
            {'\n'}
            {l(event.title)}
          </T>
          <PrimaryButton
            label={t.booking.viewTickets}
            style={{ marginTop: 24 }}
            onPress={() => {
              onClose();
              router.navigate('/(tabs)/events');
            }}
          />
          <Pressable onPress={onClose} style={{ padding: 14 }}>
            <T style={[type.body2, { color: colors.sub }]}>{t.common.close}</T>
          </Pressable>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 24 }}>
          <T style={type.h4Medium}>{t.booking.title}</T>
          <View style={st.eventRow}>
            <Img src={event.thumb} style={st.thumb} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <T numberOfLines={2} style={type.title3}>{l(event.title)}</T>
              <T style={[type.subTitle1, { color: colors.primary, marginTop: 4 }]}>{shortDateTime(event.start, lang)}</T>
            </View>
          </View>
          <View style={st.qtyRow}>
            <T style={[type.mainBody, { flex: 1 }]}>{t.booking.quantity}</T>
            <Pressable disabled={qty <= 1} onPress={() => setQty((q) => q - 1)} style={[st.qtyBtn, qty <= 1 && { opacity: 0.4 }]}>
              <T style={st.qtySign}>−</T>
            </Pressable>
            <T style={[type.h4, { width: 48, textAlign: 'center' }]} testID="ticket-qty">{qty}</T>
            <Pressable disabled={qty >= 10} onPress={() => setQty((q) => q + 1)} style={[st.qtyBtn, qty >= 10 && { opacity: 0.4 }]}>
              <T style={st.qtySign}>+</T>
            </Pressable>
          </View>
          <View style={st.line} />
          <View style={st.priceRow}>
            <T style={[type.body2, { color: colors.sub }]}>{t.booking.unitPrice}</T>
            <T style={type.body2}>{price(event.price)} x {qty}</T>
          </View>
          <View style={st.priceRow}>
            <T style={type.title2}>{t.booking.total}</T>
            <T style={[type.h4Medium, { color: colors.primary }]}>{price(event.price * qty)}</T>
          </View>
          <PrimaryButton label={f(t.booking.confirm, { price: price(event.price * qty) })} loading={loading} onPress={confirm} style={{ marginTop: 20 }} />
        </View>
      )}
    </BottomSheet>
  );
}

const st = StyleSheet.create({
  eventRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16 },
  thumb: { width: 64, height: 64, borderRadius: 12 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 24 },
  qtyBtn: { width: 38, height: 38, borderRadius: 10, backgroundColor: 'rgba(86,105,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  qtySign: { fontSize: 22, lineHeight: 26, color: colors.primary },
  line: { height: 1, backgroundColor: colors.borderSoft, marginVertical: 18 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  check: { width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(41,214,151,0.15)', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
});
