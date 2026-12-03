import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthScaffold } from '../components/layout/AuthScaffold';
import { TextField } from '../components/ui/TextField';
import { toast } from '../components/ui/Toast';
import { PrimaryButton, SocialButton, T, TitleBar } from '../components/ui/core';
import { useApp } from '../store/AppStore';
import { colors, type } from '../theme';
import { ValidateKey, validateConfirm, validateEmail, validateName, validatePassword } from '../utils/validate';
import { useI18n } from '../i18n';

type Errs = Partial<Record<'name' | 'email' | 'password' | 'confirm', ValidateKey | null>>;

export default function SignUp() {
  const app = useApp();
  const { t, f: fmt, tk } = useI18n();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Errs>({});
  const [loading, setLoading] = useState(false);

  const check = (v = f): Errs => ({
    name: validateName(v.name),
    email: validateEmail(v.email),
    password: validatePassword(v.password),
    confirm: validateConfirm(v.password, v.confirm),
  });

  const set = (k: keyof typeof f) => (v: string) => {
    const next = { ...f, [k]: v };
    setF(next);
    if (errors[k]) setErrors((e) => ({ ...e, [k]: check(next)[k] }));
  };

  const submit = async () => {
    const e = check();
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setLoading(true);
    const r = await app.signUp(f.name, f.email, f.password);
    setLoading(false);
    if (!r.ok) return toast(tk(r.message!), true);
    toast(fmt(t.auth.otpSent, { code: r.message! }));
    router.push('/verification');
  };

  const social = async (p: 'Google' | 'Facebook') => {
    await app.socialSignIn(p);
    router.replace('/(tabs)');
  };

  return (
    <AuthScaffold>
      <TitleBar />
      <T style={[type.h4, { marginLeft: 29, marginTop: 11, marginBottom: 20 }]}>{t.auth.signUp}</T>
      <View style={{ gap: 19 }}>
        <TextField icon="menu_user" placeholder={t.auth.fullName} autoCapitalize="words" value={f.name} onChangeText={set('name')} error={errors.name && t.validate[errors.name]} />
        <TextField icon="mail" placeholder={t.auth.email} keyboardType="email-address" value={f.email} onChangeText={set('email')} error={errors.email && t.validate[errors.email]} />
        <TextField icon="lock" password placeholder={t.auth.password} value={f.password} onChangeText={set('password')} error={errors.password && t.validate[errors.password]} />
        <TextField icon="lock" password placeholder={t.auth.confirmPassword} value={f.confirm} onChangeText={set('confirm')} onSubmitEditing={submit} error={errors.confirm && t.validate[errors.confirm]} />
      </View>

      <PrimaryButton label={t.auth.signUp} loading={loading} onPress={submit} style={{ marginTop: 40 }} />

      <T style={[type.title2, st.or]}>{t.common.or}</T>
      <View style={{ marginTop: 5 }}>
        <SocialButton provider="Google" onPress={() => social('Google')} />
      </View>
      <View style={{ marginTop: 17 }}>
        <SocialButton provider="Facebook" onPress={() => social('Facebook')} />
      </View>

      <View style={st.footer}>
        <T style={type.body2}>{t.auth.haveAccount}  </T>
        <Pressable hitSlop={8} onPress={() => (router.canGoBack() ? router.back() : router.replace('/sign-in'))}>
          <T style={[type.body2, { color: colors.primary }]}>{t.auth.signIn}</T>
        </Pressable>
      </View>
    </AuthScaffold>
  );
}

const st = StyleSheet.create({
  or: { color: colors.orText, textAlign: 'center', marginTop: 36 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
});
