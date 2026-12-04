import { GlassSurface } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { ActivityIndicator, Text } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

type Props = { value: string; isGenerating: boolean; cardName: string };

/** 選択中の名刺の交換用QRコード */
export function CardQRCode({ value, isGenerating, cardName }: Props) {
  return (
    <GlassSurface radius={28} style={{ width: 220, minHeight: 208, padding: 12, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {isGenerating ? (
        <ActivityIndicator accessibilityLabel="QRコード生成中" color={colors.text} />
      ) : value ? (
        <QRCode value={value} size={168} quietZone={12} />
      ) : (
        <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>QRコードを生成できませんでした</Text>
      )}
      {!!value && (
        <Text numberOfLines={1} style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>
          {cardName} の交換用QR
        </Text>
      )}
    </GlassSurface>
  );
}
