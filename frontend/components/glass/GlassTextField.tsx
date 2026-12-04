import { colors, fonts, radii, spacing } from '@/constants/theme';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewProps } from 'react-native';

import { GlassSurface } from './GlassSurface';
import { Icon } from './Icon';

export type GlassTextFieldProps = TextInputProps & {
  label: string;
  password?: boolean;
  containerStyle?: ViewProps['style'];
};

export function GlassTextField({
  label,
  password = false,
  secureTextEntry = false,
  containerStyle,
  style,
  editable,
  ...props
}: GlassTextFieldProps) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = password || secureTextEntry;
  const visibilityLabel = revealed ? 'パスワードを隠す' : 'パスワードを表示';

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <GlassSurface radius={radii.field} tone="soft" style={styles.field}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.mutedText}
          {...props}
          editable={editable}
          secureTextEntry={isPassword && !revealed}
          style={[styles.input, style]}
        />
        {isPassword && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visibilityLabel}
            disabled={editable === false}
            onPress={() => setRevealed((previous) => !previous)}
            style={styles.visibility}>
            <Icon name={revealed ? 'eyeOff' : 'eye'} size={20} color={colors.mutedText} strokeWidth={1.6} />
          </Pressable>
        )}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  // ラベルは補足の段階（13/400 #4A4A52）。入力欄の中身を主役にする
  label: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.secondaryText },
  field: { minHeight: 52, flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1, minHeight: 50, paddingHorizontal: spacing.sm, fontFamily: fonts.regular, fontSize: 15, color: colors.text,
    // Web のフォーカス枠を消す（面の縁で十分）
    ...({ outlineStyle: 'none' } as object),
  },
  visibility: { width: 44, height: 44, marginRight: 4, justifyContent: 'center', alignItems: 'center' },
});
