import { colors, fonts, radii, spacing } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewProps } from 'react-native';

import { GlassSurface } from './GlassSurface';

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
      <GlassSurface radius={radii.field} style={styles.field}>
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
            <Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.secondaryText} />
          </Pressable>
        )}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  field: { minHeight: 52, flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1, minHeight: 50, paddingHorizontal: spacing.sm, fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  visibility: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
});
