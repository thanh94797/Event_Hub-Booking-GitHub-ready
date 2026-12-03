import { router } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AuthScaffold } from '../components/layout/AuthScaffold';
import { TextField } from '../components/ui/TextField';
import { toast } from '../components/ui/Toast';
import { PrimaryButton, T, TitleBar } from '../components/ui/core';
import { useApp } from '../store/AppStore';
import { type } from '../theme';
import { ValidateKey, validateEmail, validatePassword } from '../utils/validate';
import { useI18n } from '../i18n';

/** Quên mật khẩu: bước 1 nhập email → server gửi mã; bước 2 nhập mã + mật khẩu mới. */
export default function ResetPassword() {
  const app = useApp();
  const { t, f, tk } = useI18n();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<ValidateKey | null>(null);
  const [pwError, setPwError] = useState<ValidateKey | null>(null);
  const [loading, setLoading] = useState(false);

  const sendCode = async () => {
    const e = validateEmail(email);
    setError(e);
    if (e) return;
    setLoading(true);
    const r = await app.resetPassword(email);
    setLoading(false);
    if (!r.ok) return toast(tk(r.message!, r.params), true);
    // Chưa có dịch vụ email: server (chế độ phát triển) trả mã về để hiển thị
    toast(r.params?.code ? f(t.auth.otpSent, { code: r.params.code }) : tk(r.message!, r.params));
    setStep('code');
  };

  const save = async () => {
    const pe = validatePassword(password);
    setPwError(pe);
    if (code.length !== 4) return toast(t.auth.otpMissing, true);
    if (pe) return;
    setLoading(true);
    const r = await app.confirmResetPassword(email, code, password);
    setLoading(false);
    toast(tk(r.message!, r.params), !r.ok);
    if (r.ok) router.back();
  };

  return (
    <AuthScaffold blobs={false}>
      <TitleBar onBack={step === 'code' ? () => setStep('email') : undefined} />
      <View style={{ paddingHorizontal: 28, marginTop: 11, marginBottom: 26 }}>
        <T style={type.h4Medium}>{t.auth.resetTitle}</T>
        <T style={[type.body2, { width: 260, marginTop: 12 }]}>
          {step === 'email' ? t.auth.resetDesc : f(t.auth.resetCodeDesc, { email: email.trim() })}
        </T>
      </View>
      {step === 'email' ? (
        <>
          <TextField
            icon="mail"
            placeholder={t.auth.email}
            keyboardType="email-address"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              if (error) setError(validateEmail(v));
            }}
            onSubmitEditing={sendCode}
            error={error && t.validate[error]}
          />
          <PrimaryButton label={t.common.send} loading={loading} onPress={sendCode} style={{ marginTop: 40 }} />
        </>
      ) : (
        <>
          <View style={{ gap: 19 }}>
            <TextField
              icon="lock"
              placeholder={t.auth.resetCode}
              keyboardType="number-pad"
              maxLength={4}
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
            />
            <TextField
              icon="lock"
              password
              placeholder={t.auth.newPassword}
              value={password}
              onChangeText={(v) => {
                setPassword(v);
                if (pwError) setPwError(validatePassword(v));
              }}
              onSubmitEditing={save}
              error={pwError && t.validate[pwError]}
            />
          </View>
          <PrimaryButton label={t.auth.resetSave} loading={loading} onPress={save} style={{ marginTop: 40 }} />
        </>
      )}
    </AuthScaffold>
  );
}
