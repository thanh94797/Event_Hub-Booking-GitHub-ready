import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { BottomSheet } from '../../components/sheets/BottomSheet';
import { ProfileHeader, ReadMore } from '../../components/profile/ProfileHeader';
import { TextField } from '../../components/ui/TextField';
import { toast } from '../../components/ui/Toast';
import { IconButton, PrimaryButton, T, TitleBar } from '../../components/ui/core';
import { ALL_INTERESTS } from '../../mocks/data';
import { Icon } from '../../icons/Icon';
import { useApp } from '../../store/AppStore';
import { colors, type } from '../../theme';
import { ValidateKey, validateName } from '../../utils/validate';
import { useI18n } from '../../i18n';

// Màu chip sở thích theo Figma
const CHIP_COLORS = ['#6B7AED', '#EE544A', '#FF8D5D', '#7D67EE', '#29D697', '#39D1F2'];

export default function Profile() {
  const app = useApp();
  const { t, l } = useI18n();
  const user = app.user;
  const [edit, setEdit] = useState(false);
  const [pick, setPick] = useState(false);
  const [name, setName] = useState('');
  const [about, setAbout] = useState('');
  const [nameErr, setNameErr] = useState<ValidateKey | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  if (!user) return null;

  const openEdit = () => {
    setName(user.name);
    setAbout(l(user.about));
    setNameErr(null);
    setEdit(true);
  };
  const save = () => {
    const e = validateName(name);
    setNameErr(e);
    if (e) return;
    app.updateProfile({ name: name.trim(), about: about.trim() });
    setEdit(false);
    toast(t.profile.updated);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <TitleBar title={t.profile.title} onBack={() => router.navigate('/(tabs)')} right={<IconButton name="more_v" label={t.settings.title} onPress={() => router.push('/settings')} />} />
      <ScrollView contentContainerStyle={{ paddingTop: 25, paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        <ProfileHeader avatar="avatarDavid" name={user.name} following={user.following} followers={user.followers} />

        <Pressable onPress={openEdit} style={st.editBtn}>
          <Icon name="edit_primary" size={24} />
          <T style={[type.mainBody, { color: colors.primary, marginLeft: 13 }]}>{t.profile.edit}</T>
        </Pressable>

        <View style={{ paddingHorizontal: 20 }}>
          <T style={[type.title1, { marginTop: 25, opacity: 0.84 }]}>{t.profile.about}</T>
          <View style={{ marginTop: 10 }}>
            <ReadMore text={l(user.about)} />
          </View>

          <View style={st.interestRow}>
            <T style={type.title1}>{t.profile.interest}</T>
            <Pressable
              onPress={() => {
                setInterests(user.interests);
                setPick(true);
              }}
              style={st.change}
            >
              <View style={[StyleSheet.absoluteFill, { borderRadius: 14, backgroundColor: colors.primary, opacity: 0.1 }]} />
              <Icon name="edit3_primary" size={14} />
              <T style={st.changeText}>{t.profile.change}</T>
            </Pressable>
          </View>
          <View style={st.chips}>
            {user.interests.map((it, i) => (
              <View key={it} style={[st.chip, { backgroundColor: CHIP_COLORS[i % CHIP_COLORS.length] }]}>
                <T style={st.chipText}>{t.interests[it as keyof typeof t.interests] ?? it}</T>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <BottomSheet visible={edit} onClose={() => setEdit(false)} ghost={false}>
        <T style={[type.h4Medium, { marginLeft: 24, marginBottom: 16 }]}>{t.profile.edit}</T>
        <TextField icon="menu_user" placeholder={t.auth.fullName} autoCapitalize="words" value={name} onChangeText={setName} error={nameErr && t.validate[nameErr]} />
        <TextInput
          value={about}
          onChangeText={setAbout}
          placeholder={t.profile.aboutPlaceholder}
          placeholderTextColor={colors.sub}
          multiline
          maxLength={300}
          style={st.textarea}
        />
        <T style={[type.subTitle2, { color: colors.sub, alignSelf: 'flex-end', marginRight: 29, marginTop: 4 }]}>{about.length}/300</T>
        <PrimaryButton label={t.common.save} onPress={save} style={{ marginTop: 16 }} />
      </BottomSheet>

      <BottomSheet visible={pick} onClose={() => setPick(false)} ghost={false}>
        <T style={[type.h4Medium, { marginLeft: 24, marginBottom: 16 }]}>{t.profile.interest}</T>
        <View style={[st.chips, { paddingHorizontal: 24 }]}>
          {ALL_INTERESTS.map((it) => {
            const on = interests.includes(it);
            return (
              <Pressable
                key={it}
                onPress={() => setInterests((x) => (on ? x.filter((k) => k !== it) : [...x, it]))}
                style={[st.chip, { backgroundColor: on ? colors.primary : '#F2F2F7' }]}
              >
                <T style={[st.chipText, !on && { color: colors.title }]}>{t.interests[it as keyof typeof t.interests] ?? it}</T>
              </Pressable>
            );
          })}
        </View>
        <PrimaryButton
          label={t.common.save}
          style={{ marginTop: 24 }}
          onPress={() => {
            app.updateProfile({ interests });
            setPick(false);
          }}
        />
      </BottomSheet>
    </View>
  );
}

const st = StyleSheet.create({
  editBtn: {
    width: 154,
    height: 50,
    alignSelf: 'center',
    marginTop: 21,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  interestRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20 },
  change: { width: 90, height: 28, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  changeText: { fontFamily: type.body3.fontFamily, fontSize: 10, lineHeight: 13, color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  chip: { height: 31, paddingHorizontal: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  chipText: { fontFamily: type.title3.fontFamily, fontSize: 13, lineHeight: 17, color: '#fff' },
  textarea: {
    ...type.body3,
    width: 317,
    height: 110,
    alignSelf: 'center',
    marginTop: 19,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    textAlignVertical: 'top',
    outlineStyle: 'none',
  } as object,
});
