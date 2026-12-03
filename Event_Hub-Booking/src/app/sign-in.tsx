import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import type { TextInputRef } from '../components/ui/TextField';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthScaffold } from '../components/layout/AuthScaffold';
import { TextField } from '../components/ui/TextField';
import { Toggle } from '../components/ui/Toggle';
import { toast } from '../components/ui/Toast';
import { PrimaryButton, SocialButton, T } from '../components/ui/core';
import { Icon } from '../icons/Icon';
import { useApp } from '../store/AppStore';
import { colors, type } from '../theme';
import { useInsets } from '../utils/layout';
import { validateEmail, validatePassword } from '../utils/validate';
import { useI18n } from '../i18n';
import type { ValidateKey } from '../utils/validate';

export default function SignIn() {
  const app = useApp();
  const { t, tk } = useI18n();
  const insets = useInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: ValidateKey | null; password?: ValidateKey | null }>({});
  const [loading, setLoading] = useState(false);
  const pwRef = useRef<TextInputRef>(null);

  const submit = async () => {
    const e = { email: validateEmail(email), password: validatePassword(password) };
    setErrors(e);
    if (e.email || e.password) return;
    setLoading(true);
    const r = await app.signIn(email, password);
    setLoading(false);
    if (r.ok) router.replace('/(tabs)');
    else toast(tk(r.message!, r.params), true);
  };

  const social = async (p: 'Google' | 'Facebook') => {
    setLoading(true);
    const r = await app.socialSignIn(p);
    setLoading(false);
    toast(tk(r.message!, r.params));
    router.replace('/(tabs)');
  };

  return (
    <AuthScaffold style={{ paddingTop: insets.top + 29 }}>
      {/* Group 33499: logo 162x114 */}
      <View style={{ alignItems: 'center' }}>
        <Icon name="logo_signin" width={162} />
      </View>
      <T style={[type.h4, st.title]}>{t.auth.signIn}</T>

      <TextField
        icon="mail"
        placeholder={t.auth.email}
        keyboardType="email-address"
        returnKeyType="next"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          if (errors.email) setErrors((x) => ({ ...x, email: validateEmail(v) }));
        }}
        onSubmitEditing={() => pwRef.current?.focus()}
        error={errors.email && t.validate[errors.email]}
      />
      <View style={{ height: 19 }} />
      <TextField
        ref={pwRef}
        icon="lock"
        password
        placeholder={t.auth.password}
        returnKeyType="done"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (errors.password) setErrors((x) => ({ ...x, password: validatePassword(v) }));
        }}
        onSubmitEditing={submit}
        error={errors.password && t.validate[errors.password]}
      />

      <View style={st.rememberRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Toggle value={app.remember} onChange={app.setRemember} />
          <T style={{ marginLeft: 8.7 }}>{t.auth.remember}</T>
        </View>
        <Pressable hitSlop={8} onPress={() => router.push('/reset-password')}>
          <T>{t.auth.forgot}</T>
        </Pressable>
      </View>

      <PrimaryButton label={t.auth.signIn} loading={loading} onPress={submit} style={{ marginTop: 36 }} />

      <T style={[type.title2, st.or]}>{t.common.or}</T>
      <View style={{ marginTop: 5 }}>
        <SocialButton provider="Google" onPress={() => social('Google')} />
      </View>
      <View style={{ marginTop: 17 }}>
        <SocialButton provider="Facebook" onPress={() => social('Facebook')} />
      </View>

      <View style={st.footer}>
        <T style={type.body2}>{t.auth.noAccount}  </T>
        <Pressable hitSlop={8} onPress={() => router.push('/sign-up')}>
          <T style={[type.body2, { color: colors.primary }]}>{t.auth.signUp}</T>
        </Pressable>
      </View>
    </AuthScaffold>
  );
}

const st = StyleSheet.create({
  title: { marginLeft: 29, marginTop: 30, marginBottom: 21 },
  rememberRow: {
    width: 317,
    alignSelf: 'center',
    marginTop: 20,
    height: 23,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  or: { color: colors.orText, textAlign: 'center', marginTop: 24 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
});
