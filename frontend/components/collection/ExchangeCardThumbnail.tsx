import { MeishiCard } from '@/components/glass';
import { apiClient } from '@/utils/api';

/** 「○○の名刺で交換」の横に置く極小の名刺（26x16） */
export function ExchangeCardThumbnail({ imageUrl, imageKey, width = 26 }: { imageUrl?: string | null; imageKey?: string; width?: number }) {
  const uri = apiClient.resolveCardImageUrl(imageUrl ?? undefined, imageKey);
  return <MeishiCard uri={uri} size="sm" width={width} shadow={false} style={{ borderRadius: 3 }} accessibilityLabel="交換に使った名刺" />;
}
