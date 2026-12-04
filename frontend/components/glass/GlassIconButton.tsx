import { radii } from '@/constants/theme';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { GlassSurface } from './GlassSurface';

export type GlassIconButtonProps = Omit<PressableProps, 'children' | 'accessibilityLabel'> & {
  accessibilityLabel: string;
  icon: ReactNode;
};

export function GlassIconButton({ icon, style, disabled, accessibilityState, ...props }: GlassIconButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, disabled: disabled ?? undefined }}
      disabled={disabled}
      style={(state) => [
        (disabled || state.pressed) && styles.dimmed,
        typeof style === 'function' ? style(state) : style,
      ]}>
      <GlassSurface radius={radii.pill} style={styles.surface}>{icon}</GlassSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  surface: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dimmed: { opacity: 0.55 },
});
