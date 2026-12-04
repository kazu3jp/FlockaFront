import { AppText, GlassSurface, Icon, MeishiCard } from '@/components/glass';
import { colors, radii, spacing } from '@/constants/theme';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/glass/Pressable';

type Props = {
  cardName: string;
  /** 小さな名刺の画像。無ければ淡いグラデーション */
  imageUri?: string;
  /** 'light': 地の上（高さ 32）/ 'dark': カメラの上（高さ 44） */
  tone?: 'light' | 'dark';
  /** 渡すと押せるチップになる（名刺の切り替えなど） */
  onPress?: () => void;
  /** 名前の後ろの言葉（既定「で交換」） */
  suffix?: string;
};

/** 「[小さな名刺] 写真部 で交換」のチップ（モック Main / ExchangeSwitch）。 */
export function ExchangeWithChip({ cardName, imageUri, tone = 'light', onPress, suffix = 'で交換' }: Props) {
  const dark = tone === 'dark';
  const content = (
    <GlassSurface
      radius={radii.pill}
      tone={dark ? 'dark' : 'soft'}
      intensity={dark ? 16 : 0}
      style={[styles.chip, dark ? styles.dark : styles.light]}>
      <MeishiCard uri={imageUri} size="sm" width={dark ? 26 : 22} shadow={false} accessibilityLabel="" style={styles.thumb} />
      <AppText variant="caption" tone={dark ? 'inverse' : 'secondary'} numberOfLines={1} style={styles.text}>
        <AppText variant="captionBold" tone={dark ? 'inverse' : 'default'}>{cardName}</AppText>
        {` ${suffix}`}
      </AppText>
      {onPress && <Icon name="down" size={16} color={dark ? colors.white : colors.text} strokeWidth={1.8} />}
    </GlassSurface>
  );

  if (!onPress) {
    return <View accessible accessibilityRole="text" accessibilityLabel={`${cardName} ${suffix}`}>{content}</View>;
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${cardName} ${suffix}（名刺を変える）`}
      onPress={onPress}
      style={({ pressed }) => pressed && styles.pressed}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, maxWidth: 220 },
  light: { height: 32, paddingLeft: spacing.xs, paddingRight: 12 },
  dark: { height: 44, paddingLeft: 10, paddingRight: 12 },
  thumb: { flexShrink: 0 },
  text: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
});
