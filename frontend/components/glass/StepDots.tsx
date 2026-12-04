import { colors, radii, spacing } from '@/constants/theme';
import { StyleSheet, View, type ViewProps } from 'react-native';

export type StepDotsProps = Pick<ViewProps, 'style' | 'accessibilityLabel'> & {
  count: number;
  /** 現在の位置（0始まり） */
  current: number;
};

export function StepDots({ count, current, style, accessibilityLabel }: StepDotsProps) {
  return (
    <View accessible accessibilityLabel={accessibilityLabel ?? `全${count}ステップ中、${current + 1}ステップ目`} style={[styles.row, style]}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.dot, index === current && styles.current]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: 6, height: 6, borderRadius: radii.pill, backgroundColor: colors.inactive },
  current: { width: 18, backgroundColor: colors.text },
});
