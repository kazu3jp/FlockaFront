import { CARD_ASPECT_RATIO } from '@/constants/card';
import { colors, radii } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { Image, type ImageSource } from 'expo-image';
import { useReducedMotion } from 'react-native-reanimated';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

export function CardPhoto({ uri, fallbackSource, style }: {
  uri?: string | null;
  fallbackSource?: number | ImageSource;
  style?: StyleProp<ViewStyle>;
}) {
  const reduceMotion = useReducedMotion();
  const source = uri ? { uri } : fallbackSource;
  return (
    <View style={[styles.frame, style]}>
      {source ? (
        <Image source={source} style={styles.image} contentFit="cover" cachePolicy="memory-disk" transition={reduceMotion ? 0 : 220} accessibilityLabel="名刺画像" />
      ) : (
        <Ionicons name="image-outline" size={32} color={colors.mutedText} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', height: '100%' },
  frame: {
    width: '100%',
    aspectRatio: CARD_ASPECT_RATIO,
    borderRadius: radii.card,
    backgroundColor: colors.mist,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
