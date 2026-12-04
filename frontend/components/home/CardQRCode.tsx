import { AppText, GlassSurface, SecondaryButton } from '@/components/glass';
import { colors, radii, shadows, spacing } from '@/constants/theme';
import { memo } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

type Props = { value: string; isGenerating: boolean; onRetry: () => void };

/** QR の面の大きさ（モック: 208×208、内側 20） */
const PANEL = 208;
const INSET = 20;
/** 面の縁 1px を除いた内側に収める */
const QR_SIZE = PANEL - INSET * 2 - 2;

/** 選択中の名刺の交換用 QR。すりガラスの面 1 枚に直接のせる。出せなかったときは再試行できる。 */
export const CardQRCode = memo(function CardQRCode({ value, isGenerating, onRetry }: Props) {
  return (
    <GlassSurface radius={radii.panel} style={[styles.panel, shadows.panel]}>
      {isGenerating ? (
        <ActivityIndicator accessibilityLabel="QRコードを作っています" color={colors.text} />
      ) : value ? (
        <QRCode value={value} size={QR_SIZE} quietZone={0} color={colors.text} backgroundColor="transparent" ecl="M" />
      ) : (
        <>
          <AppText variant="caption" style={styles.error}>QRを表示できませんでした</AppText>
          <SecondaryButton label="再試行" onPress={onRetry} />
        </>
      )}
    </GlassSurface>
  );
});

const styles = StyleSheet.create({
  panel: { width: PANEL, height: PANEL, padding: INSET, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  error: { textAlign: 'center', paddingHorizontal: spacing.xxs },
});
