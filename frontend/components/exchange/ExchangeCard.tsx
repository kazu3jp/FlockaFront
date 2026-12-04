import { GlassSurface } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { apiClient, type Card } from '@/utils/api';
import { MaterialIcons } from '@expo/vector-icons';
import { Image, StyleSheet, Text } from 'react-native';

export function ExchangeCard({ card }: { card: Card }) {
  const hasImage = card.image_url || card.image_key;
  if (hasImage) {
    return (
      <Image
        accessibilityLabel={card.card_name}
        source={{ uri: apiClient.resolveCardImageUrl(card.image_url, card.image_key) }}
        resizeMode="contain"
        style={[styles.card, { backgroundColor: colors.glass }]}
      />
    );
  }
  return (
    <GlassSurface radius={22} style={styles.card}>
      <MaterialIcons name="badge" size={36} color={colors.secondaryText} />
      <Text numberOfLines={2} style={styles.name}>{card.card_name}</Text>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', aspectRatio: 91 / 55, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 8 },
  name: { color: colors.text, fontFamily: fonts.bold, fontSize: 20, textAlign: 'center', paddingHorizontal: 16 },
});
