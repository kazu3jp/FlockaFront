import { colors, type as typeScale } from '@/constants/theme';
import { Text, type TextProps } from 'react-native';

export type AppTextVariant = keyof typeof typeScale;
export type AppTextTone = 'default' | 'secondary' | 'muted' | 'inverse' | 'danger';

const toneColors: Record<AppTextTone, string> = {
  default: colors.text,
  secondary: colors.secondaryText,
  muted: colors.mutedText,
  inverse: colors.white,
  danger: colors.danger,
};

export type AppTextProps = TextProps & {
  /** hero 36 / display 28 / title 22 / body 15 / bodyBold / caption 13 / captionBold / label 11（英字ラベル）/ tag 10（名刺の上のラベル） */
  variant?: AppTextVariant;
  /** 省略時は variant の標準色（caption と label は #4A4A52） */
  tone?: AppTextTone;
};

/** 文字の段階をそろえるためのテキスト。直接 fontSize を書かずにこれを使う。 */
export function AppText({ variant = 'body', tone, style, ...props }: AppTextProps) {
  return (
    <Text
      accessibilityRole={variant === 'hero' || variant === 'display' || variant === 'title' ? 'header' : undefined}
      {...props}
      style={[typeScale[variant], tone && { color: toneColors[tone] }, style]}
    />
  );
}
