import { colors, radii } from '@/constants/theme';
import { StyleSheet, View, type ViewProps } from 'react-native';

export type StepDotsProps = Pick<ViewProps, 'style' | 'accessibilityLabel'> & {
  count: number;
  /** 現在の位置（0始まり） */
  current: number;
  /** 暗い地（写真の上）に置くとき */
  inverse?: boolean;
};

/** 位置を示すドット。今の位置だけ 14px の横長、ほかは 5px の丸（モック Main.dc.html）。 */
export function StepDots({ count, current, inverse = false, style, accessibilityLabel }: StepDotsProps) {
  return (
    <View accessible accessibilityLabel={accessibilityLabel ?? `全${count}ステップ中、${current + 1}ステップ目`} style={[styles.row, style]}>
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            { backgroundColor: inverse ? 'rgba(255,255,255,0.45)' : colors.inactive },
            index === current && [styles.current, { backgroundColor: inverse ? colors.white : colors.text }],
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 5, height: 5, borderRadius: radii.pill },
  current: { width: 14 },
});
