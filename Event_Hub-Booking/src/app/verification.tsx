import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import type { TextInputRef } from '../components/ui/TextField';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AuthScaffold } from '../components/layout/AuthScaffold';
import { toast } from '../components/ui/Toast';
import { PrimaryButton, T, TitleBar } from '../components/ui/core';
import { useApp } from '../store/AppStore';
import { colors, type } from '../theme';
import { useI18n } from '../i18n';

const LEN = 4;
const RESEND = 20;

export default function Verification() {
  const app = useApp();
  const { t, f, tk } = useI18n();
  const [digits, setDigits] = useState<string[]>(Array(LEN).fill(''));
  const [focus, setFocus] = useState(0);
  const [seconds, setSeconds] = useState(RESEND);
  const [loading, setLoading] = useState(false);
  const refs = useRef<(TextInputRef | null)[]>([]);

  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  const submit = async (code = digits.join('')) => {
    if (code.length < LEN) return toast(t.auth.otpMissing, true);
    setLoading(true);
    const r = await app.verifyOtp(code);
    setLoading(false);
    if (r.ok) {
      toast(tk(r.message!));
      router.replace('/(tabs)');
    } else {
      toast(tk(r.message!), true);
      setDigits(Array(LEN).fill(''));
      refs.current[0]?.focus();
    }
  };

  const onChange = (i: number, v: string) => {
    const clean = v.replace(/\D/g, '');
    const next = [...digits];
    if (clean.length > 1) {
      // dán cả mã
      clean.slice(0, LEN).split('').forEach((c, k) => (next[k] = c));
      setDigits(next);
      refs.current[Math.min(clean.length, LEN - 1)]?.focus();
    } else {
      next[i] = clean;
      setDigits(next);
      if (clean && i < LEN - 1) refs.current[i + 1]?.focus();
    }
    if (next.every(Boolean)) submit(next.join(''));
  };

  const resend = async () => {
    const r = await app.sendOtp();
    if (!r.ok) return toast(tk(r.message!, r.params), true);
    toast(f(t.auth.otpNew, { code: r.message! }));
    setSeconds(RESEND);
  };

  const email = app.pendingEmail();

  return (
    <AuthScaffold blobs={false}>
      <TitleBar />
      <View style={{ paddingHorizontal: 28, marginTop: 11 }}>
        <T style={type.h4Medium}>{t.auth.verification}</T>
        <T style={[type.body2, { width: 260, marginTop: 12 }]}>{f(t.auth.verifyDesc, { target: email || 'demo@eventhub.com' })}</T>
      </View>

      <View style={st.boxes}>
        {digits.map((d, i) => (
          <TextInput
            key={i}
            ref={(r) => {
              refs.current[i] = r;
            }}
            value={d}
            autoFocus={i === 0}
            onFocus={() => setFocus(i)}
            onChangeText={(v) => onChange(i, v)}
            onKeyPress={({ nativeEvent }) => {
              if (nativeEvent.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus();
            }}
            keyboardType="number-pad"
            maxLength={i === 0 ? LEN : 1}
            placeholder="-"
            placeholderTextColor={colors.border}
            allowFontScaling={false}
            style={[st.box, focus === i && { borderColor: colors.primary }]}
          />
        ))}
      </View>

      <PrimaryButton label={t.auth.continue} loading={loading} onPress={() => submit()} style={{ marginTop: 40 }} />

      <View style={st.resend}>
        {seconds > 0 ? (
          <T style={type.body2}>
            {t.auth.resendIn} <T style={[type.body2, { color: colors.primary }]}>0:{String(seconds).padStart(2, '0')}</T>
          </T>
        ) : (
          <Pressable hitSlop={8} onPress={resend}>
            <T style={[type.body2, { color: colors.primary }]}>{t.auth.resend}</T>
          </Pressable>
        )}
      </View>
    </AuthScaffold>
  );
}

const st = StyleSheet.create({
  boxes: { flexDirection: 'row', justifyContent: 'center', gap: 29, marginTop: 27 },
  box: {
    width: 55,
    height: 55,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: 'center',
    ...type.h4,
    outlineStyle: 'none',
  } as object,
  resend: { alignItems: 'center', marginTop: 24 },
});
