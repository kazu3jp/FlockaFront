import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CARD_ASPECT_RATIO } from '@/constants/card';
import { colors, fonts, spacing } from '@/constants/theme';
import { apiClient, type CollectionItem } from '@/utils/api';

export function CollectionCardImage({ card, transition }: { card: CollectionItem['card']; transition: number }) {
  const uri = apiClient.resolveCardImageUrl(card.image_url, card.image_key);
  const [failedUri, setFailedUri] = useState<string>();

  return (
    <View style={styles.imageFrame}>
      {uri && uri !== failedUri ? (
        <Image
          accessibilityLabel={`${card.card_name}の名刺画像`}
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          cachePolicy="memory-disk"
          recyclingKey={uri}
          transition={transition}
          onError={() => setFailedUri(uri)}
        />
      ) : (
        <>
          <Ionicons name="image-outline" size={24} color={colors.mutedText} />
          <Text style={styles.fallback} numberOfLines={2}>{card.card_name}</Text>
        </>
      )}
    </View>
  );
}

export const CollectionGridItem = memo(function CollectionGridItem({ item, showExchangeCard, transition }: { item: CollectionItem; showExchangeCard: boolean; transition: number }) {
  const exchangeCard = showExchangeCard ? item.my_card_name : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.card.card_name}の名刺を開く${exchangeCard ? `、${exchangeCard}の名刺で交換` : ''}`}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/card-detail', params: { id: item.id } })}
    >
      <CollectionCardImage card={item.card} transition={transition} />
      {!!exchangeCard && <Text numberOfLines={1} style={styles.label}>{exchangeCard}</Text>}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  cell: { flex: 1 },
  pressed: { opacity: 0.7 },
  label: {
    position: 'absolute', top: 6, left: 6, maxWidth: '90%', borderRadius: 8,
    paddingHorizontal: 6, backgroundColor: 'rgba(17,17,19,0.78)',
    color: colors.white, fontFamily: fonts.bold, fontSize: 10, lineHeight: 16,
  },
  imageFrame: {
    width: '100%', aspectRatio: CARD_ASPECT_RATIO, borderRadius: 6, overflow: 'hidden',
    backgroundColor: colors.mist, alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
  },
  fallback: { paddingHorizontal: spacing.xs, fontFamily: fonts.bold, color: colors.text, textAlign: 'center' },
});
