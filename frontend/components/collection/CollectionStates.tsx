import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { GlassSurface, SecondaryButton } from '@/components/glass';
import { colors, fonts, spacing } from '@/constants/theme';

export function CollectionState({ message, loading, onRetry }: {
  message: string;
  loading?: boolean;
  onRetry?: () => void;
}) {
  return (
    <GlassSurface style={styles.panel}>
      {loading && <ActivityIndicator color={colors.text} />}
      <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>
      {onRetry && <SecondaryButton label="再試行" onPress={onRetry} />}
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  panel: { marginTop: spacing.md, padding: spacing.md, gap: spacing.sm },
  message: { fontFamily: fonts.regular, color: colors.secondaryText, textAlign: 'center' },
});
