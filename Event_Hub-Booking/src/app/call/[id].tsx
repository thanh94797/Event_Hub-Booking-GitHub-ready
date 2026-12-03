import { BlurView } from 'expo-blur';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Img, T } from '../../components/ui/core';
import { useI18n } from '../../i18n';
import { ChatIcon, ChatIconName } from '../../icons/ChatIcons';
import { useChat } from '../../store/ChatStore';
import { colors, type } from '../../theme';
import { duration } from '../../utils/format';
import { useInsets } from '../../utils/layout';

type Phase = 'calling' | 'ringing' | 'connected';

function CallButton({ icon, label, active, danger, onPress }: { icon: ChatIconName; label: string; active?: boolean; danger?: boolean; onPress: () => void }) {
  return (
    <View style={{ alignItems: 'center', width: 76 }}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: !!active }}
        style={[st.btn, danger ? st.btnDanger : active ? st.btnActive : null]}
      >
        <ChatIcon name={icon} size={danger ? 30 : 26} color={danger ? '#fff' : active ? colors.primaryDeep : '#fff'} strokeWidth={1.9} />
      </Pressable>
      <T numberOfLines={1} style={[type.subTitle2, { color: 'rgba(255,255,255,0.85)', marginTop: 8 }]}>{label}</T>
    </View>
  );
}

/**
 * Màn hình gọi thoại / video.
 * Bản demo mô phỏng kết nối (chưa có máy chủ WebRTC); camera trước được bật thật khi gọi video.
 */
export default function CallScreen() {
  const { id, type: callType } = useLocalSearchParams<{ id: string; type: 'voice' | 'video' }>();
  const cid = String(id);
  const isVideo = callType === 'video';
  const chat = useChat();
  const conv = chat.byId(cid);
  const { t } = useI18n();
  const insets = useInsets();

  const [phase, setPhase] = useState<Phase>('calling');
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(isVideo);
  const [cameraOn, setCameraOn] = useState(isVideo);
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [camPerm, requestCam] = useCameraPermissions();
  const [micPerm, requestMic] = useMicrophonePermissions();
  const [pulse] = useState(() => new Animated.Value(0));
  const ended = useRef(false);

  // Xin quyền khi gọi video
  useEffect(() => {
    if (!isVideo) return;
    if (camPerm && !camPerm.granted && camPerm.canAskAgain) requestCam();
    if (micPerm && !micPerm.granted && micPerm.canAskAgain) requestMic();
  }, [isVideo, camPerm, micPerm, requestCam, requestMic]);

  // Mô phỏng: đang gọi → đổ chuông → kết nối
  useEffect(() => {
    const a = setTimeout(() => setPhase('ringing'), 1200);
    const b = setTimeout(() => {
      setPhase('connected');
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }, 3600);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'connected') return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  // Vòng sóng lan tỏa quanh avatar khi chưa kết nối
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const end = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    chat.addCallLog(cid, isVideo ? 'video' : 'voice', phase === 'connected' ? Math.max(1, seconds) : 0);
    router.back();
  }, [chat, cid, isVideo, phase, seconds]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      end();
      return true;
    });
    return () => sub.remove();
  }, [end]);

  const status = phase === 'connected' ? duration(seconds) : phase === 'ringing' ? t.call.ringing : t.call.calling;
  const showCamera = isVideo && cameraOn && camPerm?.granted;

  const ring = (scale: number, delay: number) => (
    <Animated.View
      pointerEvents="none"
      style={[
        st.ring,
        {
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45 - delay, 0] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, scale] }) }],
        },
      ]}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#100D2E' }}>
      <StatusBar style="light" />
      {/* Nền: ảnh đại diện mờ + gradient màu thương hiệu */}
      {conv && <Img src={conv.avatar} style={StyleSheet.absoluteFill} blurRadius={30} />}
      <LinearGradient colors={['rgba(74,67,236,0.88)', 'rgba(16,13,46,0.96)']} style={StyleSheet.absoluteFill} />

      {/* Video gọi: camera của mình (PiP) */}
      {showCamera && (
        <View style={[st.pip, { top: insets.top + 12 }]}>
          <CameraView style={StyleSheet.absoluteFill} facing={facing} mirror={facing === 'front'} />
        </View>
      )}
      {isVideo && !camPerm?.granted && camPerm && (
        <Pressable onPress={requestCam} style={[st.permBox, { top: insets.top + 12 }]}>
          <T style={[type.subTitle1, { color: '#fff', textAlign: 'center' }]}>{t.call.permission}</T>
          <T style={[type.subTitle1, { color: colors.cyan, marginTop: 6 }]}>{t.call.grant}</T>
        </Pressable>
      )}

      <View style={[st.center, { paddingTop: insets.top + (isVideo ? 140 : 90) }]}>
        <View style={st.avatarWrap}>
          {phase !== 'connected' && (
            <>
              {ring(1.9, 0)}
              {ring(1.5, 0.1)}
            </>
          )}
          {conv && <Img src={conv.avatar} style={st.avatar} />}
        </View>
        <T style={[type.h4Medium, { color: '#fff', marginTop: 28 }]}>{conv?.name}</T>
        <T style={[type.body2, { color: 'rgba(255,255,255,0.8)', marginTop: 6 }]}>
          {isVideo ? t.chat.videoCall : t.chat.voiceCall} • {status}
        </T>
      </View>

      <BlurView intensity={30} tint="dark" style={[st.controls, { paddingBottom: Math.max(insets.bottom, 20) + 10 }]}>
        <View style={st.row}>
          {isVideo ? (
            <>
              <CallButton icon="flip" label={t.call.flip} onPress={() => setFacing((x) => (x === 'front' ? 'back' : 'front'))} />
              <CallButton icon={cameraOn ? 'video' : 'videoOff'} label={t.call.camera} active={!cameraOn} onPress={() => setCameraOn((v) => !v)} />
            </>
          ) : (
            <CallButton icon="speaker" label={t.call.speaker} active={speaker} onPress={() => setSpeaker((v) => !v)} />
          )}
          <CallButton icon={muted ? 'micOff' : 'mic'} label={muted ? t.call.unmute : t.call.mute} active={muted} onPress={() => setMuted((v) => !v)} />
          <CallButton icon="hangup" label={t.call.end} danger onPress={end} />
        </View>
        <T style={st.note}>{t.call.demoNote}</T>
      </BlurView>
    </View>
  );
}

const st = StyleSheet.create({
  center: { alignItems: 'center' },
  avatarWrap: { width: 128, height: 128, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 128, height: 128, borderRadius: 64, backgroundColor: '#fff' },
  avatar: { width: 128, height: 128, borderRadius: 64, borderWidth: 3, borderColor: 'rgba(255,255,255,0.6)' },
  pip: { position: 'absolute', right: 16, width: 112, height: 160, borderRadius: 18, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,255,255,0.5)', zIndex: 2 },
  permBox: { position: 'absolute', right: 16, width: 150, padding: 12, borderRadius: 16, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', zIndex: 2 },
  controls: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 22, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-evenly' },
  btn: { width: 60, height: 60, borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  btnActive: { backgroundColor: '#fff' },
  btnDanger: { backgroundColor: colors.red, width: 64, height: 64, borderRadius: 32 },
  note: { ...type.subTitle2, fontSize: 11, color: 'rgba(255,255,255,0.55)', textAlign: 'center', marginTop: 16, paddingHorizontal: 24 },
});
