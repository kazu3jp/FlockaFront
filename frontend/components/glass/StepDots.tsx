import { colors, radii } from '@/constants/theme';
import { StyleSheet, View, type ViewProps } from 'react-native';

export type StepDotsProps = Pick<ViewProps, 'style' | 'accessibilityLabel'> & {
  count: number;
  /** 現在の位置（0始まり） */
  current: number;
  /** 暗い地（写真の上）に置くとき */
  inverse?: boolean;
  /** 手順（作成・登録）として使う。済んだステップを少し濃くする */
  progress?: boolean;
};

/**
 * 位置を示すドット（モック Create*.dc.html）。今の位置だけ 18×6 の横長、ほかは 6 の丸、間は 6。
 * progress のときは済んだステップを黒 45%、これからを黒 20% にする。
 */
export function StepDots({ count, current, inverse = false, progress = false, style, accessibilityLabel }: StepDotsProps) {
  const colorOf = (index: number) => {
    if (index === current) return inverse ? colors.white : colors.text;
    if (inverse) return 'rgba(255,255,255,0.45)';
    return progress && index < current ? colors.stepDone : colors.stepTodo;
  };
  return (
    <View accessible accessibilityLabel={accessibilityLabel ?? `全${count}ステップ中、${current + 1}ステップ目`} style={[styles.row, style]}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.dot, index === current && styles.current, { backgroundColor: colorOf(index) }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: radii.pill },
  current: { width: 18 },
});
