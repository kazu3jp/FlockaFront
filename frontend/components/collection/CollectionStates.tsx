import { StyleSheet, Text, View } from 'react-native';

import { CARD_ASPECT_RATIO } from '@/constants/card';
import { GlassSurface, SecondaryButton } from '@/components/glass';
import { colors, fonts, spacing } from '@/constants/theme';

export function CollectionState({ message, loading, onRetry, album }: {
  message: string;
  loading?: boolean;
  album?: boolean;
  onRetry?: () => void;
}) {
  if (loading) {
    return (
      <View accessible accessibilityLabel={message} style={styles.skeletons}>
        {Array.from({ length: album ? 3 : 1 }, (_, index) => (
          <View key={index} style={styles.row}>
            <View style={styles.skeleton} />
            {album && <View style={styles.skeleton} />}
          </View>
        ))}
      </View>
    );
  }
  return (
    <GlassSurface style={styles.panel}>
      <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>
      {onRetry && <SecondaryButton label="再試行" onPress={onRetry} />}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  skeletons: { marginTop: spacing.md, gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.xs },
  skeleton: { flex: 1, aspectRatio: CARD_ASPECT_RATIO, borderRadius: 6, backgroundColor: colors.mist },
  panel: { marginTop: spacing.md, padding: spacing.md, gap: spacing.sm },
  message: { fontFamily: fonts.regular, color: colors.secondaryText, textAlign: 'center' },
});
