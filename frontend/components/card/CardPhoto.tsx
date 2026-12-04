import { CARD_ASPECT_RATIO } from '@/constants/card';
import { colors, radii } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

export function CardPhoto({ uri, style }: { uri?: string | null; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.frame, style]}>
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel="名刺画像" />
      ) : (
        <Ionicons name="image-outline" size={32} color={colors.mutedText} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
