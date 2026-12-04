import { colors, fonts, radii, spacing } from '@/constants/theme';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { GlassSurface } from './GlassSurface';

export type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  loading?: boolean;
};

export function PrimaryButton(props: ButtonProps) {
  return <Button {...props} primary />;
}

export function SecondaryButton(props: ButtonProps) {
  return <Button {...props} primary={false} />;
}

function Button({ primary, label, loading = false, disabled, style, accessibilityState, ...props }: ButtonProps & {
  primary: boolean;
}) {
  const unavailable = loading || disabled === true;
  const color = primary ? colors.white : colors.text;
  const content = loading
    ? <ActivityIndicator color={color} />
    : <Text style={[styles.label, { color }]}>{label}</Text>;

  return (
    <Pressable
      accessibilityLabel={label}
      {...props}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, busy: loading, disabled: unavailable }}
      disabled={unavailable}
      style={(state) => [
        (unavailable || state.pressed) && styles.dimmed,
        typeof style === 'function' ? style(state) : style,
      ]}>
      {primary
        ? <View style={[styles.surface, styles.primary]}>{content}</View>
        : <GlassSurface radius={radii.pill} style={styles.surface}>{content}</GlassSurface>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  surface: { minHeight: 52, borderRadius: radii.pill, paddingHorizontal: spacing.md, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.text },
  label: { fontFamily: fonts.bold, fontSize: 16, textAlign: 'center' },
  dimmed: { opacity: 0.55 },
});
