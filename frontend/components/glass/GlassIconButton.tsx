import { colors, radii, shadows } from '@/constants/theme';
import type { ReactNode } from 'react';
import { StyleSheet, View, type PressableProps } from 'react-native';
import { Pressable } from './Pressable';

import { GlassSurface, type GlassTone } from './GlassSurface';
import { Icon, type IconName } from './Icon';

export type GlassIconButtonProps = Omit<PressableProps, 'children' | 'accessibilityLabel'> & {
  accessibilityLabel: string;
  /** 任意の中身。name を渡したときは不要 */
  icon?: ReactNode;
  /** モックの線アイコン */
  name?: IconName;
  /** 直径。標準 44、目立たせる操作は 60 */
  size?: number;
  /** glass: すりガラス / solid: 黒（メモを書く・読み取るなど、画面で一番押してほしい丸ボタン） */
  variant?: 'glass' | 'solid';
  /** 写真・カメラの上に置くとき */
  tone?: GlassTone;
};

/** 丸いボタン（戻る・閉じる・その他・メモなど）。左上・右上に置く。 */
export function GlassIconButton({
  icon,
  name,
  size = 44,
  variant = 'glass',
  tone = 'light',
  style,
  disabled,
  accessibilityState,
  ...props
}: GlassIconButtonProps) {
  const color = variant === 'solid' || tone === 'dark' ? colors.white : colors.text;
  const content = icon ?? (name ? <Icon name={name} size={size >= 56 ? 24 : 20} color={color} strokeWidth={1.8} /> : null);
  const frame = { width: size, height: size, borderRadius: size / 2 };

  return (
    <Pressable
      hitSlop={size < 44 ? (44 - size) / 2 : undefined}
      {...props}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, disabled: disabled ?? undefined }}
      disabled={disabled}
      style={(state) => [
        (disabled || state.pressed) && styles.dimmed,
        typeof style === 'function' ? style(state) : style,
      ]}>
      {variant === 'solid'
        ? <View style={[styles.center, frame, styles.solid, size >= 56 && shadows.button]}>{content}</View>
        : <GlassSurface radius={radii.pill} tone={tone} style={[styles.center, frame]}>{content}</GlassSurface>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  solid: { backgroundColor: colors.text },
  dimmed: { opacity: 0.55 },
});
