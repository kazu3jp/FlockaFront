import { colors, radii } from '@/constants/theme';
import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';

export type GlassSurfaceProps = ViewProps & {
  radius?: number;
  intensity?: number;
};

export function GlassSurface({
  children,
  radius = radii.panel,
  intensity = 30,
  style,
  ...props
}: GlassSurfaceProps) {
  return (
    <View {...props} style={[styles.root, { borderRadius: radius }, style]}>
      <View pointerEvents="none" style={[styles.backdrop, { borderRadius: radius }]} aria-hidden>
        {Platform.OS !== 'android' && intensity > 0 && (
          <BlurView intensity={intensity} tint="light" style={StyleSheet.absoluteFillObject} />
        )}
        <View style={styles.tint} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { borderWidth: 1, borderColor: colors.glassBorder },
  backdrop: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  tint: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.glass },
});
