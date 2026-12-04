import { colors, fonts, radii, spacing } from '@/constants/theme';
import { StyleSheet, Text, View, type PressableProps } from 'react-native';
import { Pressable } from './Pressable';
import type { ReactNode } from 'react';

import { GlassSurface } from './GlassSurface';
import { Icon, type IconName } from './Icon';

export type ChipProps = Omit<PressableProps, 'children'> & {
  label: string;
  icon?: IconName;
  /** 選択中（黒地に白文字） */
  selected?: boolean;
  /** md: 高さ 34（タグ・絞り込み）/ lg: 高さ 40（入力中のリンクなど、押して直せるピル） */
  size?: 'md' | 'lg';
  /** 渡すと、後ろに × を出して外せるようにする */
  onRemove?: () => void;
  /** × の読み上げ（既定は「○○を外す」） */
  removeLabel?: string;
};

/** 小さなすりガラスのピル（タグ・リンク・絞り込み）。高さ 34、13/700。 */
export function Chip({
  label, icon, selected = false, size = 'md', onPress, onRemove, removeLabel, disabled, style, ...props
}: ChipProps) {
  const color = selected ? colors.white : colors.text;
  const height = size === 'lg' ? 40 : 34;
  const content = (
    <View style={styles.content}>
      {icon && <Icon name={icon} size={14} color={color} strokeWidth={2} />}
      <Text style={[styles.label, { color }]} numberOfLines={1}>{label}</Text>
    </View>
  );
  const chipStyle = [styles.chip, { height }, onRemove && styles.removable];
  const surface = (inner: ReactNode) => selected
    ? <View style={[chipStyle, styles.selected]}>{inner}</View>
    : <GlassSurface radius={radii.pill} tone="soft" intensity={0} style={chipStyle}>{inner}</GlassSurface>;

  if (onRemove) {
    // 外せるピル: 名前の部分は押して直せる（onPress）、後ろの × で外す
    return (
      <View style={typeof style === 'function' ? undefined : style}>
        {surface(
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={label}
              disabled={disabled || !onPress}
              onPress={onPress}
              {...props}
              style={({ pressed }) => [styles.labelPart, pressed && styles.pressed]}>
              {content}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={removeLabel ?? `${label}を外す`}
              disabled={disabled}
              hitSlop={6}
              onPress={onRemove}
              style={({ pressed }) => [styles.remove, { height }, pressed && styles.pressed]}>
              <Icon name="close" size={14} color={selected ? colors.white : colors.secondaryText} strokeWidth={2} />
            </Pressable>
          </>,
        )}
      </View>
    );
  }

  const body = surface(content);
  if (!onPress) return <View style={typeof style === 'function' ? undefined : style}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      hitSlop={5}
      onPress={onPress}
      disabled={disabled}
      {...props}
      style={(state) => [state.pressed && styles.pressed, typeof style === 'function' ? style(state) : style]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { height: 34, paddingHorizontal: spacing.sm, justifyContent: 'center' },
  removable: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4, maxWidth: '100%' },
  selected: { borderRadius: radii.pill, backgroundColor: colors.text },
  content: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  labelPart: { height: '100%', justifyContent: 'center', flexShrink: 1 },
  remove: { width: 32, alignItems: 'center', justifyContent: 'center' },
  // 行の高さを決めておく（無いと Android で g などの下が切れる）
  label: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, flexShrink: 1 },
  pressed: { opacity: 0.6 },
});
