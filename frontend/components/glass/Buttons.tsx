import { colors, fonts, radii, spacing } from '@/constants/theme';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type PressableProps } from 'react-native';
import { Pressable } from './Pressable';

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
            {icon && <Icon name={icon} size={20} color={disabled === true ? styles.unavailableLabel.color : colors.white} strokeWidth={1.8} />}
            <Text style={[styles.primaryLabel, disabled === true && styles.unavailableLabel]} numberOfLines={1}>{label}</Text>
          </View>
        )}
    </Pressable>
  );
}

export type SecondaryButtonProps = ButtonProps & {
  /**
   * glass: すりガラスのピル（既定）/
   * onDark: カメラなど暗い面の上に置く白いピル（すりガラスだと濁るため）
   */
  tone?: 'glass' | 'onDark';
  /** 幅いっぱい（高さ 52・15/700。はじめの画面の「ログイン」など、主ボタンと並べる副ボタン） */
  fullWidth?: boolean;
};

/**
 * サブ操作。小さなすりガラスのピル（高さ 44）。中身の幅で、中央に置かれる。
 * fullWidth で主ボタンと同じ寸法のすりガラスのボタンになる。
 */
export function SecondaryButton({
  label, loading = false, disabled, style, accessibilityState, icon, tone = 'glass', fullWidth = false, ...props
}: SecondaryButtonProps) {
  const unavailable = loading || disabled === true;
  const content = loading
    ? <ActivityIndicator color={colors.text} />
    : (
      <View style={styles.content}>
        {icon && <Icon name={icon} size={18} />}
        <Text style={[styles.secondaryLabel, fullWidth && styles.secondaryLabelLarge]} numberOfLines={1}>{label}</Text>
      </View>
    );
  return (
    <Pressable
      accessibilityLabel={label}
      {...props}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, busy: loading, disabled: unavailable }}
      disabled={unavailable}
      style={(state) => [
        fullWidth ? styles.secondaryFull : styles.secondaryPressable,
        (unavailable || state.pressed) && styles.dimmed,
        typeof style === 'function' ? style(state) : style,
      ]}>
      {tone === 'onDark'
        ? <View style={[styles.secondary, styles.onDark, fullWidth && styles.secondaryLarge]}>{content}</View>
        : (
          <GlassSurface
            radius={fullWidth ? 26 : radii.pill}
            tone={fullWidth ? 'light' : 'soft'}
            intensity={fullWidth ? 16 : undefined}
            style={[styles.secondary, fullWidth && styles.secondaryLarge]}>
            {content}
          </GlassSurface>
        )}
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
  primaryLabel: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: colors.white, textAlign: 'center' },
  // 押せない状態: 地は黒 32%（黒のまま薄く）。白い文字だと約 2.3:1 で読みにくいので、
  // 文字は黒 70% にする（地の #ADAEB0 に対して約 4.7:1）
  unavailable: { backgroundColor: 'rgba(17,17,19,0.32)' },
  unavailableLabel: { color: 'rgba(17,17,19,0.7)' },
  pressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  secondaryPressable: { alignSelf: 'center' },
  secondaryFull: { alignSelf: 'stretch' },
  secondary: { height: 44, paddingHorizontal: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  secondaryLarge: { height: 52, paddingHorizontal: spacing.md },
  onDark: { paddingHorizontal: spacing.md, borderRadius: radii.pill, backgroundColor: colors.white },
  secondaryLabelLarge: { fontSize: 15, lineHeight: 22 },
  secondaryLabel: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, color: colors.text },
  text: { minHeight: 44, paddingHorizontal: spacing.xs, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  textLabel: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
  dimmed: { opacity: 0.5 },
});
