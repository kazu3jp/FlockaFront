import { colors } from '@/constants/theme';
import { memo } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

type Orb = {
  id: string;
  color: string;
  /** ぼかしを含めた見た目の直径 */
  size: number;
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
  opacity?: number;
};

/**
 * 地のぼかしの円の配置。モックの filter: blur() の円を、放射グラデーションで描く。
 * CSS の blur と違い Android/iOS/Web で同じ見え方になる。
 */
const layouts = {
  // 交換・アルバム・マイページ（Main.dc.html）
  main: [
    { id: 'm1', color: colors.orb1, size: 520, left: -250, top: -10 },
    { id: 'm2', color: colors.orb2, size: 440, right: -230, top: 170, opacity: 0.9 },
    { id: 'm3', color: colors.orb3, size: 500, left: -60, bottom: -40, opacity: 0.75 },
  ],
  // ログイン・新規登録（SignIn.dc.html）
  auth: [
    { id: 'a1', color: colors.orb1, size: 540, right: -270, top: -40 },
    { id: 'a2', color: colors.orb3, size: 520, left: -280, top: 300, opacity: 0.8 },
  ],
  // 作成・編集（Create*.dc.html）
  create: [
    { id: 'c1', color: colors.orb1, size: 500, left: -230, top: 40 },
    { id: 'c2', color: colors.orb3, size: 480, right: -240, bottom: 120, opacity: 0.75 },
  ],
} satisfies Record<string, Orb[]>;

export type GlassBackgroundVariant = keyof typeof layouts;

export type GlassBackgroundProps = ViewProps & {
  /** ぼかしの円の配置 */
  variant?: GlassBackgroundVariant;
};

const Orbs = memo(function Orbs({ variant }: { variant: GlassBackgroundVariant }) {
  return (
    <View pointerEvents="none" style={styles.decorations} aria-hidden>
      {layouts[variant].map((orb: Orb) => (
        <Svg
          key={orb.id}
          width={orb.size}
          height={orb.size}
          style={[styles.orb, { left: orb.left, right: orb.right, top: orb.top, bottom: orb.bottom }]}>
          <Defs>
            <RadialGradient id={`flocka-orb-${orb.id}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={orb.color} stopOpacity={orb.opacity ?? 1} />
              <Stop offset="0.35" stopColor={orb.color} stopOpacity={(orb.opacity ?? 1) * 0.8} />
              <Stop offset="0.7" stopColor={orb.color} stopOpacity={(orb.opacity ?? 1) * 0.3} />
              <Stop offset="1" stopColor={orb.color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={orb.size / 2} cy={orb.size / 2} r={orb.size / 2} fill={`url(#flocka-orb-${orb.id})`} />
        </Svg>
      ))}
    </View>
  );
});

/** 画面の地。#F6F8FA に灰色のぼかしの円が 2〜3 個浮かぶ。 */
export function GlassBackground({ children, style, variant = 'main', ...props }: GlassBackgroundProps) {
  return (
    <View {...props} style={[styles.root, style]}>
      <Orbs variant={variant} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  decorations: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  orb: { position: 'absolute' },
});
