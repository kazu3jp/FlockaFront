import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { apiClient } from '@/utils/api';

export function ExchangeCardThumbnail({ imageUrl, imageKey }: { imageUrl?: string | null; imageKey?: string }) {
  const uri = apiClient.resolveCardImageUrl(imageUrl ?? undefined, imageKey);

  return (
    <View aria-hidden style={styles.frame}>
      {uri && <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" cachePolicy="memory-disk" recyclingKey={uri} />}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: 26, height: 16, flexShrink: 0, borderRadius: 3, overflow: 'hidden',
    borderWidth: 1, borderColor: colors.glassBorder, backgroundColor: colors.fog,
  },
});
