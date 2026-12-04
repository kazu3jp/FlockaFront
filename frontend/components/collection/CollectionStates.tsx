import { StyleSheet, View } from 'react-native';

import { AppText, GlassSurface, Icon, MeishiCard, SecondaryButton, type IconName } from '@/components/glass';
import { colors, radii, spacing } from '@/constants/theme';

/**
 * アルバムが空・見つからない・読み込めないときの表示。
 * 枠で囲まず、丸いアイコンと 2 行の文で中央に置く。
 */
export function CollectionState({ icon = 'album', title, message, actionLabel, onAction }: {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.state} accessibilityLiveRegion="polite">
      <GlassSurface radius={radii.pill} style={styles.badge}>
        <Icon name={icon} size={24} />
      </GlassSurface>
      <View style={styles.texts}>
        <AppText variant="bodyBold" style={styles.center}>{title}</AppText>
        {!!message && <AppText variant="caption" style={styles.center}>{message}</AppText>}
      </View>
      {!!actionLabel && !!onAction && <SecondaryButton label={actionLabel} onPress={onAction} />}
    </View>
  );
}

/** 読み込み中: 月の見出しと 2 列の名刺の形だけを薄く出す */
export function CollectionSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <View accessible accessibilityLabel="アルバムを読み込み中" accessibilityRole="progressbar" style={styles.skeleton}>
      <View style={styles.heading} />
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={styles.row}>
          <View style={styles.cell}><MeishiCard size="md" width="fill" shadow={false} /></View>
          <View style={styles.cell}><MeishiCard size="md" width="fill" shadow={false} /></View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  state: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  badge: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  texts: { gap: spacing.xxs, alignItems: 'center' },
  center: { textAlign: 'center' },
  skeleton: { paddingTop: spacing.md, gap: spacing.sm, opacity: 0.7 },
  heading: { width: 96, height: 18, borderRadius: radii.cardSm, backgroundColor: colors.mist, marginBottom: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: { flex: 1 },
});
