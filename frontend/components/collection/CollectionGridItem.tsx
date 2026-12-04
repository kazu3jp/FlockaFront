import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { MeishiCard, type MeishiCardSize } from '@/components/glass';
import { colors, spacing, type as typeScale } from '@/constants/theme';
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
      {!!exchangeCard && (
        <View style={styles.tag}>
          <Text numberOfLines={1} style={styles.tagLabel}>{exchangeCard}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
  // モックの黒いラベル: 高さ 16・角丸 8・10/700。名刺の上で読めるよう黒 78%
  tag: {
    position: 'absolute', top: spacing.xs, left: spacing.xs, maxWidth: '80%',
    height: 16, borderRadius: 8, paddingHorizontal: 6, justifyContent: 'center',
    backgroundColor: 'rgba(17,17,19,0.78)',
  },
  tagLabel: { ...typeScale.label, fontSize: 10, lineHeight: 14, letterSpacing: 0, color: colors.white },
});
