import { colors } from '@/constants/theme';
import { Image, StyleSheet, View, type ViewProps } from 'react-native';

export type GlassBackgroundProps = ViewProps;

export function GlassBackground({ children, style, ...props }: GlassBackgroundProps) {
  return (
    <View {...props} style={[styles.root, style]}>
      <View pointerEvents="none" style={styles.decorations} aria-hidden>
        <Image source={require('./mist.png')} style={[styles.mist, styles.top]} />
        <Image source={require('./mist.png')} style={[styles.mist, styles.right]} />
        <Image source={require('./mist.png')} style={[styles.mist, styles.bottom]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  decorations: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  mist: { position: 'absolute', opacity: 0.35 },
  top: { width: 520, height: 520, left: -200, top: -20, tintColor: colors.mist },
  right: { width: 480, height: 480, right: -210, top: 120, tintColor: colors.mist },
  bottom: { width: 520, height: 520, left: -60, bottom: -60, tintColor: colors.fog },
});
