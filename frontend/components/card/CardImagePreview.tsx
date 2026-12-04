import { MeishiCard } from '@/components/glass';
import { View } from 'react-native';

type CardImagePreviewProps = {
  imageUri?: string | null;
  /** 表示幅（高さは名刺比率から計算） */
  width?: number;
};

/** 名刺作成フローの名刺画像プレビュー */
export function CardImagePreview({ imageUri, width = 280 }: CardImagePreviewProps) {
  return (
    <View style={{ alignItems: 'center' }}>
      <MeishiCard uri={imageUri} size={width >= 240 ? 'lg' : 'md'} width={width} accessibilityLabel="名刺画像" />
    </View>
  );
}
