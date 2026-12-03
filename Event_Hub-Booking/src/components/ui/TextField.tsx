import React, { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, TextInputProps, View } from 'react-native';

import { Icon, SvgName } from '../../icons/Icon';
import { colors, type } from '../../theme';
import { T } from './core';
import { useI18n } from '../../i18n';

export type TextInputRef = React.ComponentRef<typeof TextInput>;

type Props = TextInputProps & {
  icon: SvgName;
  password?: boolean;
  error?: string | null;
};

/** Textbox 317x56, bo góc 12, viền #E4DFDF (Figma: Textbox). */
export const TextField = forwardRef<TextInputRef, Props>(function TextField({ icon, password, error, style, ...p }, ref) {
  const [hidden, setHidden] = useState(true);
  const [focus, setFocus] = useState(false);
  const { t } = useI18n();
  return (
    <View>
      <View style={[st.box, focus && { borderColor: colors.primary }, !!error && { borderColor: colors.red }]}>
        <View style={st.icon}>
          <Icon name={icon} size={24} />
        </View>
        <TextInput
          ref={ref}
          allowFontScaling={false}
          placeholderTextColor={colors.sub}
          secureTextEntry={password && hidden}
          autoCapitalize="none"
          onFocus={(e) => {
            setFocus(true);
            p.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocus(false);
            p.onBlur?.(e);
          }}
          style={[st.input, style]}
          {...p}
        />
        {password && (
          <Pressable hitSlop={10} onPress={() => setHidden((h) => !h)} accessibilityLabel={hidden ? t.auth.showPw : t.auth.hidePw} style={st.eye}>
            <Icon name="eye_off" size={24} replace={hidden ? undefined : { 'opacity="0.3"': 'opacity="0"' }} />
          </Pressable>
        )}
      </View>
      {!!error && <T style={st.error}>{error}</T>}
    </View>
  );
});

const st = StyleSheet.create({
  box: {
    width: 317,
    height: 56,
    alignSelf: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: { marginLeft: 13.65 },
  input: {
    ...type.body3,
    flex: 1,
    height: '100%',
    paddingLeft: 13.35,
    paddingRight: 8,
    color: colors.title,
    outlineStyle: 'none',
  } as object,
  eye: { marginRight: 15.5 },
  error: { ...type.subTitle2, color: colors.red, width: 317, alignSelf: 'center', marginTop: 4, marginLeft: 4 },
});
