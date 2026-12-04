import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { MeishiCard, type MeishiCardSize } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { apiClient, type CollectionItem } from '@/utils/api';

export function CollectionCardImage({ card, size = 'md' }: { card: CollectionItem['card']; size?: MeishiCardSize }) {
  const uri = apiClient.resolveCardImageUrl(card.image_url, card.image_key);
  return <MeishiCard uri={uri} size={size} width="fill" shadow={size !== 'sm'} accessibilityLabel={`${card.card_name}の名刺画像`} />;
}

export function CollectionGridItem({ item, showExchangeCard }: { item: CollectionItem; showExchangeCard: boolean }) {
  const exchangeCard = showExchangeCard ? item.my_card_name : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.card.card_name}の名刺を開く${exchangeCard ? `、${exchangeCard}の名刺で交換` : ''}`}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/card-detail', params: { id: item.id } })}
    >
      <CollectionCardImage card={item.card} size="sm" />
      {!!exchangeCard && <Text numberOfLines={1} style={styles.label}>{exchangeCard}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1 },
  pressed: { opacity: 0.7 },
  label: {
    position: 'absolute', top: 6, left: 6, maxWidth: '90%', borderRadius: 8,
    paddingHorizontal: 6, backgroundColor: 'rgba(17,17,19,0.78)',
    color: colors.white, fontFamily: fonts.bold, fontSize: 10, lineHeight: 16,
  },
});
