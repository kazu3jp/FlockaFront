import { SCREEN_GUTTER, spacing } from '@/constants/theme';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { AppText } from './AppText';
import { GlassIconButton } from './GlassIconButton';
import type { GlassTone } from './GlassSurface';

export type ScreenHeaderProps = {
  /** 見出し。center のときは 15/700、left のときは 22/700 */
  title?: string;
  /** 左の丸ボタンを押したとき。無ければ左は空ける */
  onBack?: () => void;
  /** 左の丸ボタンの形 */
  backIcon?: 'back' | 'close';
  backLabel?: string;
  /** 右の任意の要素（GlassIconButton など）。中央見出しの釣り合いのため、無ければ 44px 空ける */
  right?: ReactNode;
  /** 中央に置く要素（StepDots や「FLOCKA」ラベルなど）。title より優先 */
  center?: ReactNode;
  align?: 'center' | 'left';
  tone?: GlassTone;
  style?: StyleProp<ViewStyle>;
};

/**
 * 画面上部の行。左に丸い戻る、中央か左に見出し、右に任意のボタン。高さ 44、左右 24。
 * セーフエリアは含まない（呼び出し側の SafeAreaView の中に置く）。
 */
export function ScreenHeader({
  title,
  onBack,
  backIcon = 'back',
  backLabel,
  right,
  center,
  align = 'center',
  tone,
  style,
}: ScreenHeaderProps) {
  const back = onBack
    ? (
      <GlassIconButton
        accessibilityLabel={backLabel ?? (backIcon === 'close' ? '閉じる' : '戻る')}
        name={backIcon}
        tone={tone}
        onPress={onBack}
      />
    )
    : null;

  if (align === 'left') {
    return (
      <View style={[styles.row, style]}>
        {back}
        {title && <AppText variant="title" numberOfLines={1} style={styles.leftTitle}>{title}</AppText>}
        <View style={styles.leftRight}>{right}</View>
      </View>
    );
  }

  return (
    <View style={[styles.row, style]}>
      <View style={styles.side}>{back}</View>
      <View style={styles.center}>
        {center ?? (title && (
          <AppText variant="bodyBold" accessibilityRole="header" numberOfLines={1} tone={tone === 'dark' ? 'inverse' : undefined}>
            {title}
          </AppText>
        ))}
      </View>
      <View style={[styles.side, styles.sideRight]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 44, paddingHorizontal: SCREEN_GUTTER, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  side: { minWidth: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  sideRight: { justifyContent: 'flex-end' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  leftTitle: { flex: 1 },
  leftRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
