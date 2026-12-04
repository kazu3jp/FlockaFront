import { GlassSurface } from '@/components/glass';
import { colors, fonts, shadows, spacing } from '@/constants/theme';
import { StyleSheet, Text, View } from 'react-native';

export function AppLogo() {
  return (
    <View style={styles.brand}>
      <View aria-hidden style={styles.cards}>
        <View style={[styles.card, styles.leftCard]} />
        <View style={[styles.card, styles.rightCard]} />
        <GlassSurface radius={20} style={[styles.card, styles.frontCard]}>
          <Text style={styles.cardLabel}>FLOCKA</Text>
          <View style={styles.cardLine} />
        </GlassSurface>
      </View>
      <Text accessibilityRole="header" style={styles.wordmark}>Flocka</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', gap: spacing.md },
  cards: { width: '90%', maxWidth: 320, aspectRatio: 1.14, alignItems: 'center', justifyContent: 'center' },
  card: { position: 'absolute', width: '86%', aspectRatio: 91 / 55, borderRadius: 20, ...shadows.floating },
  leftCard: { backgroundColor: colors.mist, transform: [{ translateX: -12 }, { translateY: -35 }, { rotate: '-10deg' }] },
  rightCard: { backgroundColor: colors.fog, transform: [{ translateX: 12 }, { rotate: '7deg' }] },
  frontCard: {
    transform: [{ translateY: 38 }, { rotate: '-2deg' }],
    padding: spacing.md, justifyContent: 'space-between',
  },
  cardLabel: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 3, color: colors.secondaryText },
  cardLine: { width: '52%', height: 10, borderRadius: 5, backgroundColor: colors.mist },
  wordmark: { fontFamily: fonts.bold, fontSize: 36, letterSpacing: 1, color: colors.text },
});
