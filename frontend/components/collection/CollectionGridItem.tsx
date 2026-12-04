import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { CARD_ASPECT_RATIO } from '@/constants/card';
import { colors, fonts, spacing } from '@/constants/theme';
import { apiClient, type CollectionItem } from '@/utils/api';

export function CollectionCardImage({ card }: { card: CollectionItem['card'] }) {
  const uri = apiClient.resolveCardImageUrl(card.image_url, card.image_key);
  const [failedUri, setFailedUri] = useState<string>();

  return (
    <View style={styles.imageFrame}>
      {uri && uri !== failedUri ? (
        <Image
          accessibilityLabel={`${card.card_name}の名刺画像`}
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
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

export function CollectionGridItem({ item }: { item: CollectionItem }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.card.card_name}の名刺を開く`}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/card-detail', params: { id: item.id } })}
    >
      <CollectionCardImage card={item.card} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cell: { flex: 1 },
  pressed: { opacity: 0.7 },
  imageFrame: {
    width: '100%', aspectRatio: CARD_ASPECT_RATIO, borderRadius: 6, overflow: 'hidden',
    backgroundColor: colors.mist, alignItems: 'center', justifyContent: 'center', gap: spacing.xs,
  },
  fallback: { paddingHorizontal: spacing.xs, fontFamily: fonts.bold, color: colors.text, textAlign: 'center' },
});
