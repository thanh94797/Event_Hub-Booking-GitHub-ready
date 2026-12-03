import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChatIcon } from '../../icons/ChatIcons';
import { colors, type } from '../../theme';
import { duration } from '../../utils/format';
import { T } from '../ui/core';

// Hình dạng sóng âm cố định (trang trí), sáng dần theo tiến độ phát
const BARS = [6, 10, 16, 9, 14, 20, 12, 7, 15, 22, 11, 8, 17, 12, 6, 13, 19, 9, 14, 7, 11, 16, 8, 5];

/** Tin nhắn thoại: phát/tạm dừng, sóng âm theo tiến độ, thời lượng. */
export function VoiceMessage({ uri, seconds, mine }: { uri: string; seconds: number; mine: boolean }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  const total = status.duration || seconds || 1;
  const progress = Math.min(1, status.currentTime / total);
  const fg = mine ? '#fff' : colors.primary;
  const dim = mine ? 'rgba(255,255,255,0.45)' : 'rgba(86,105,255,0.3)';

  // Phát hết thì quay về đầu để có thể nghe lại
  useEffect(() => {
    if (status.didJustFinish) {
      player.pause();
      player.seekTo(0);
    }
  }, [status.didJustFinish, player]);

  return (
    <View style={st.row}>
      <Pressable
        hitSlop={8}
        accessibilityRole="button"
        onPress={() => (status.playing ? player.pause() : player.play())}
        style={[st.btn, { backgroundColor: mine ? 'rgba(255,255,255,0.22)' : 'rgba(86,105,255,0.12)' }]}
      >
        <ChatIcon name={status.playing ? 'pause' : 'play'} size={16} color={fg} />
      </Pressable>
      <View style={st.wave}>
        {BARS.map((h, i) => (
          <View key={i} style={[st.bar, { height: h, backgroundColor: i / BARS.length <= progress ? fg : dim }]} />
        ))}
      </View>
      <T style={[type.subTitle2, { color: fg, marginLeft: 8, minWidth: 30 }]}>
        {duration(status.playing || status.currentTime > 0 ? status.currentTime : total)}
      </T>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 },
  btn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: 10, height: 24 },
  bar: { width: 3, borderRadius: 2 },
});
