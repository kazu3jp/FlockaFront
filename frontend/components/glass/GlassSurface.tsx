import { colors, radii } from '@/constants/theme';
import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';

export type GlassTone = 'light' | 'soft' | 'dark';

export type GlassSurfaceProps = ViewProps & {
  radius?: number;
  /** 背景ぼかしの強さ（iOS/Web）。0 でぼかし無し */
  intensity?: number;
  /**
   * light: 標準の面（白55%）/ soft: 弱い面（タグ・入力欄、白60%でぼかし弱め）/
   * dark: 写真やカメラの上に置く面（白18%）
   */
  tone?: GlassTone;
};

const isAndroid = Platform.OS === 'android';

/**
 * すりガラスの面。白 55% ＋ 白い縁 1px ＋ 背景ぼかし。
 * Android は BlurView が重く崩れやすいので、白 72% ＋ 縁で「面」として見せる。
 */
export function GlassSurface({
  children,
  radius = radii.panel,
  intensity,
  tone = 'light',
  style,
  ...props
}: GlassSurfaceProps) {
  // 角ごとの角丸（シートの上だけ角丸など）を、ぼかしと色の層にも写す
  const flat = (StyleSheet.flatten(style) ?? {}) as ViewStyle;
  const corners = {
    borderRadius: radius,
    borderTopLeftRadius: flat.borderTopLeftRadius,
    borderTopRightRadius: flat.borderTopRightRadius,
    borderBottomLeftRadius: flat.borderBottomLeftRadius,
    borderBottomRightRadius: flat.borderBottomRightRadius,
  };
  const blur = intensity ?? (tone === 'soft' ? 16 : 24);
  const tint = tone === 'dark'
    ? colors.glassOnDark
    : isAndroid ? colors.glassAndroid : tone === 'soft' ? colors.glassSoft : colors.glass;

  return (
    <View
      {...props}
      style={[
        styles.root,
        { borderRadius: radius, borderColor: tone === 'dark' ? colors.glassOnDarkBorder : colors.glassBorder },
        isAndroid && tone !== 'dark' && styles.androidEdge,
        style,
        // Android の elevation の影は半透明の面を透けて中に灰色く写る（面が濁った灰色の板に見える）。
        // すりガラスには影を付けず、縁で面を見せる
        isAndroid && styles.noElevation,
      ]}>
      <View pointerEvents="none" style={[styles.backdrop, corners]} aria-hidden>
        {/* Web の backdrop-filter は親の overflow と角丸で切り抜かれないことがあるので、層それぞれにも角丸を付ける */}
        {!isAndroid && blur > 0 && (
          <BlurView intensity={blur} tint={tone === 'dark' ? 'dark' : 'light'} style={[StyleSheet.absoluteFill, corners]} />
        )}
        <View style={[StyleSheet.absoluteFill, corners, { backgroundColor: tint }]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // 子より前に置いた絶対配置の層は、Web では通常の子より上に描かれる（CSS の描画順）。
  // 面自体を重なりの文脈にして、ぼかしと色の層を一番下（zIndex -1）に置く。
  root: { borderWidth: 1, zIndex: 0, ...(Platform.OS === 'web' ? ({ isolation: 'isolate' } as object) : null) },
  backdrop: { ...StyleSheet.absoluteFillObject, overflow: 'hidden', zIndex: -1 },
  // Android では縁が地と溶けるので、下側だけ少し濃くして面の輪郭を出す
  noElevation: { elevation: 0 },
  androidEdge: { borderColor: 'rgba(255,255,255,0.95)', borderBottomColor: 'rgba(17,17,19,0.06)' },
});
