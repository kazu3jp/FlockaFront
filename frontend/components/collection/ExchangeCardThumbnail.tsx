import { StyleSheet } from 'react-native';

import { MeishiCard } from '@/components/glass';
import { apiClient } from '@/utils/api';

/**
 * 交換に使った自分の名刺の極小の見本。
 * 詳細の「○○の名刺で交換」は 26x16、アルバムの絞り込みのピルは 18x12（モックの寸法）。
 */
export function ExchangeCardThumbnail({ imageUrl, imageKey, width = 26, height = 16 }: {
  imageUrl?: string | null;
  imageKey?: string;
  width?: number;
  height?: number;
}) {
  const uri = apiClient.resolveCardImageUrl(imageUrl ?? undefined, imageKey);
  return (
    <MeishiCard
      uri={uri}
      size="sm"
      width={width}
      shadow={false}
      style={[styles.thumbnail, { height, aspectRatio: undefined }]}
      accessibilityLabel="交換に使った名刺"
    />
  );
}

const styles = StyleSheet.create({
  thumbnail: { borderRadius: 3 },
});
