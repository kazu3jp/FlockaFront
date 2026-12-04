import { colors, fonts, radii, spacing } from '@/constants/theme';
import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { GlassSurface } from './GlassSurface';
import { Icon, type IconName } from './Icon';

export type ChipProps = Omit<PressableProps, 'children'> & {
  label: string;
  icon?: IconName;
  /** 選択中（黒地に白文字） */
  selected?: boolean;
};

/** 小さなすりガラスのピル（タグ・リンク・絞り込み）。高さ 34、13/700。 */
export function Chip({ label, icon, selected = false, onPress, style, ...props }: ChipProps) {
  const color = selected ? colors.white : colors.text;
  const content = (
    <View style={styles.content}>
      {icon && <Icon name={icon} size={14} color={color} strokeWidth={2} />}
      <Text style={[styles.label, { color }]} numberOfLines={1}>{label}</Text>
    </View>
  );
  const body = selected
    ? <View style={[styles.chip, styles.selected]}>{content}</View>
    : <GlassSurface radius={radii.pill} tone="soft" intensity={0} style={styles.chip}>{content}</GlassSurface>;

  if (!onPress) return <View style={typeof style === 'function' ? undefined : style}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      hitSlop={5}
      onPress={onPress}
      {...props}
      style={(state) => [state.pressed && styles.pressed, typeof style === 'function' ? style(state) : style]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { height: 34, paddingHorizontal: spacing.sm, justifyContent: 'center' },
  selected: { borderRadius: radii.pill, backgroundColor: colors.text },
  content: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontFamily: fonts.bold, fontSize: 13 },
  pressed: { opacity: 0.6 },
});
