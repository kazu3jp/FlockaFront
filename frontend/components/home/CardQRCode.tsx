import { GlassSurface, SecondaryButton } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { memo } from 'react';
import { ActivityIndicator, Text } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

type Props = { value: string; isGenerating: boolean; cardName: string; onRetry: () => void };

/** 選択中の名刺の交換用QRコード */
export const CardQRCode = memo(function CardQRCode({ value, isGenerating, cardName, onRetry }: Props) {
  return (
    <GlassSurface radius={28} style={{ width: 220, minHeight: 208, padding: 12, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {isGenerating ? (
        <ActivityIndicator accessibilityLabel="QRコード生成中" color={colors.text} />
      ) : value ? (
        <QRCode value={value} size={168} quietZone={12} />
      ) : (
        <>
          <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>QRを表示できませんでした</Text>
          <SecondaryButton label="再試行" onPress={onRetry} />
        </>
      )}
      {!!value && (
        <Text numberOfLines={1} style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>
          {cardName} の交換用QR
        </Text>
      )}
    </GlassSurface>
  );
});
