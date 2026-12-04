import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { Pressable } from '@/components/glass/Pressable';

import { CardTag, MeishiCard, type MeishiCardSize } from '@/components/glass';
import { spacing } from '@/constants/theme';
import { apiClient, type CollectionItem } from '@/utils/api';

export function CollectionCardImage({ card, size = 'md', priority }: {
  card: CollectionItem['card'];
  size?: MeishiCardSize;
  priority?: 'low' | 'normal' | 'high';
}) {
  const uri = apiClient.resolveCardImageUrl(card.image_url, card.image_key);
  return (
    <MeishiCard
      uri={uri}
      size={size}
      width="fill"
      shadow={size !== 'sm'}
      priority={priority}
      accessibilityLabel={`${card.card_name}の名刺画像`}
    />
  );
}

/** アルバムの 1 枚。左上の黒い小さなラベルは、こちらが交換に使った名刺の名前 */
export function CollectionGridItem({ item, showExchangeCard }: { item: CollectionItem; showExchangeCard: boolean }) {
  const exchangeCard = showExchangeCard ? item.my_card_name : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.card.card_name}の名刺を開く${exchangeCard ? `、${exchangeCard}の名刺で交換` : ''}`}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/card-detail', params: { id: item.id } })}
    >
      <CollectionCardImage card={item.card} />
      {!!exchangeCard && <CardTag label={exchangeCard} style={styles.tag} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
  tag: { top: spacing.xs, left: spacing.xs },
});
