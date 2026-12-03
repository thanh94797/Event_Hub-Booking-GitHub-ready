import * as Location from 'expo-location';
import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';

import { cityCenter } from '../../constants/geo';
import { Icon } from '../../icons/Icon';
import type { EventItem } from '../../types/models';
import { LIGHT_MAP_STYLE } from './mapStyle';
import { EventMapHandle, EventMapProps, PIN } from './types';

const hasCoords = (e: EventItem): e is EventItem & { lat: number; lng: number } => typeof e.lat === 'number' && typeof e.lng === 'number';

/**
 * Bản đồ thật (Android: Google Maps, iOS: Apple Maps) với ghim sự kiện theo danh mục.
 * Chạy được trong Expo Go không cần API key; bản build riêng cần Google Maps API key (xem README).
 */
export const EventMap = forwardRef<EventMapHandle, EventMapProps>(function EventMap(
  { events, selectedId, onSelect, cityId, topInset = 0, bottomInset = 0 },
  ref,
) {
  const map = useRef<MapView>(null);
  const [showMe, setShowMe] = useState(false);
  const pins = useMemo(() => events.filter(hasCoords), [events]);
  const [initialRegion] = useState(() => ({ ...cityCenter(cityId), latitudeDelta: 0.12, longitudeDelta: 0.12 }));

  // Android vẽ marker tuỳ biến thành ảnh: cho phép cập nhật lúc đầu / khi đổi ghim được chọn, rồi tắt để bản đồ mượt
  const renderKey = `${selectedId ?? ''}|${pins.map((p) => p.id).join(',')}`;
  const [settledKey, setSettledKey] = useState('');
  const tracking = settledKey !== renderKey;
  useEffect(() => {
    if (!tracking) return;
    const t = setTimeout(() => setSettledKey(renderKey), 800);
    return () => clearTimeout(t);
  }, [tracking, renderKey]);

  useImperativeHandle(ref, () => ({
    focus: (e) => {
      if (!hasCoords(e)) return;
      map.current?.animateCamera({ center: { latitude: e.lat, longitude: e.lng }, zoom: 15 }, { duration: 450 });
    },
    locate: async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!perm.granted) return false;
        setShowMe(true);
        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        map.current?.animateCamera({ center: { latitude: pos.coords.latitude, longitude: pos.coords.longitude }, zoom: 14 }, { duration: 500 });
        return true;
      } catch {
        return false;
      }
    },
  }));

  return (
    <MapView
      ref={map}
      style={StyleSheet.absoluteFill}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      customMapStyle={LIGHT_MAP_STYLE}
      initialRegion={initialRegion}
      showsUserLocation={showMe}
      showsMyLocationButton={false}
      showsCompass={false}
      toolbarEnabled={false}
      mapPadding={{ top: topInset, bottom: bottomInset, left: 0, right: 0 }}
    >
      {pins.map((e) => {
        const on = e.id === selectedId;
        return (
          <Marker
            key={e.id}
            identifier={e.id}
            coordinate={{ latitude: e.lat, longitude: e.lng }}
            anchor={{ x: 0.5, y: 1 }}
            onPress={() => onSelect(e.id)}
            tracksViewChanges={tracking}
            zIndex={on ? 2 : 1}
          >
            <View style={[st.pin, on && st.pinOn]}>
              <Icon name={PIN[e.category]} width={42} />
            </View>
          </Marker>
        );
      })}
    </MapView>
  );
});

const st = StyleSheet.create({
  // Chừa lề để ghim phóng to không bị cắt khi chụp thành ảnh
  pin: { padding: 4 },
  pinOn: { transform: [{ scale: 1.15 }] },
});
