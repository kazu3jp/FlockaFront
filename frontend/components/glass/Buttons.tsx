import { colors, fonts, radii, spacing } from '@/constants/theme';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { GlassSurface } from './GlassSurface';
import { Icon, type IconName } from './Icon';

export type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  loading?: boolean;
  /** ラベルの左のアイコン */
  icon?: IconName;
};

/**
 * 主ボタン。1 画面に 1 つだけ。黒・高さ 52・角丸 26。幅は親いっぱい（下に固定して使う）。
 */
export function PrimaryButton({ label, loading = false, disabled, style, accessibilityState, icon, ...props }: ButtonProps) {
  const unavailable = loading || disabled === true;
  return (
    <Pressable
      accessibilityLabel={label}
      {...props}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, busy: loading, disabled: unavailable }}
      disabled={unavailable}
      style={(state) => [
        styles.primary,
        unavailable && styles.unavailable,
        state.pressed && styles.pressed,
        typeof style === 'function' ? style(state) : style,
      ]}>
      {loading
        ? <ActivityIndicator color={colors.white} />
        : (
          <View style={styles.content}>
            {icon && <Icon name={icon} size={20} color={colors.white} strokeWidth={1.8} />}
            <Text style={[styles.primaryLabel]} numberOfLines={1}>{label}</Text>
          </View>
        )}
    </Pressable>
  );
}

/**
 * サブ操作。小さなすりガラスのピル（高さ 44）。中身の幅で、中央に置かれる。
 * 主ボタンと並べて幅いっぱいにしない。
 */
export function SecondaryButton({ label, loading = false, disabled, style, accessibilityState, icon, ...props }: ButtonProps) {
  const unavailable = loading || disabled === true;
  return (
    <Pressable
      accessibilityLabel={label}
      {...props}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, busy: loading, disabled: unavailable }}
      disabled={unavailable}
      style={(state) => [
        styles.secondaryPressable,
        (unavailable || state.pressed) && styles.dimmed,
        typeof style === 'function' ? style(state) : style,
      ]}>
      <GlassSurface radius={radii.pill} tone="soft" style={styles.secondary}>
        {loading
          ? <ActivityIndicator color={colors.text} />
          : (
            <View style={styles.content}>
              {icon && <Icon name={icon} size={18} />}
              <Text style={styles.secondaryLabel} numberOfLines={1}>{label}</Text>
            </View>
          )}
      </GlassSurface>
    </Pressable>
  );
}

export type TextButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  /** default: 黒 / muted: 灰 / danger: 削除など */
  tone?: 'default' | 'muted' | 'danger';
  icon?: IconName;
  loading?: boolean;
  children?: ReactNode;
};

/** 文字だけのボタン（「パスワードを忘れた」「新規登録はこちら」「削除」など）。高さ 44 を確保する。 */
export function TextButton({ label, tone = 'default', icon, loading, disabled, style, accessibilityState, ...props }: TextButtonProps) {
  const unavailable = loading || disabled === true;
  const color = tone === 'danger' ? colors.danger : tone === 'muted' ? colors.secondaryText : colors.text;
  return (
    <Pressable
      accessibilityLabel={label}
      {...props}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, busy: loading, disabled: unavailable }}
      disabled={unavailable}
      hitSlop={4}
      style={(state) => [
        styles.text,
        (unavailable || state.pressed) && styles.dimmed,
        typeof style === 'function' ? style(state) : style,
      ]}>
      {loading
        ? <ActivityIndicator color={color} />
        : (
          <View style={styles.content}>
            {icon && <Icon name={icon} size={16} color={color} strokeWidth={1.8} />}
            <Text style={[styles.textLabel, { color }]}>{label}</Text>
          </View>
        )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    height: 52,
    borderRadius: 26,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  primaryLabel: { fontFamily: fonts.bold, fontSize: 15, color: colors.white, textAlign: 'center' },
  unavailable: { opacity: 0.35 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  secondaryPressable: { alignSelf: 'center' },
  secondary: { height: 44, paddingHorizontal: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  secondaryLabel: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  text: { minHeight: 44, paddingHorizontal: spacing.xs, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  textLabel: { fontFamily: fonts.bold, fontSize: 13 },
  dimmed: { opacity: 0.5 },
});
