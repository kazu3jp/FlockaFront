import { colors, fonts, radii, spacing } from '@/constants/theme';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { GlassSurface } from './GlassSurface';

export type SegmentedOption<Key extends string = string> = {
  key: Key;
  label: string;
  icon?: ReactNode | ((color: string) => ReactNode);
};

export type SegmentedSwitchProps<Key extends string = string> = {
  options: readonly SegmentedOption<Key>[];
  value: Key;
  onChange: (value: Key) => void;
};

export function SegmentedSwitch<Key extends string>({ options, value, onChange }: SegmentedSwitchProps<Key>) {
  const [width, setWidth] = useState(0);
  const selectedIndex = options.findIndex(({ key }) => key === value);
  const segmentWidth = width / Math.max(options.length, 1);
  const position = useSharedValue(Math.max(selectedIndex, 0));

  useEffect(() => {
    position.value = withTiming(Math.max(selectedIndex, 0), { duration: 200 });
  }, [position, selectedIndex]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: position.value * segmentWidth }],
  }));

  return (
    <GlassSurface radius={radii.pill} style={styles.surface}>
      <View accessibilityRole="tablist" style={styles.row} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {selectedIndex >= 0 && width > 0 && (
          <Animated.View pointerEvents="none" style={[styles.indicator, { width: segmentWidth }, indicatorStyle]} />
        )}
        {options.map(({ key, label, icon }) => {
          const selected = key === value;
          const color = selected ? colors.white : colors.secondaryText;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              onPress={() => { if (!selected) onChange(key); }}
              style={styles.option}>
              {typeof icon === 'function' ? icon(color) : icon}
              <Text style={[styles.label, { color }]} numberOfLines={1}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  surface: { padding: 4 },
  row: { flexDirection: 'row' },
  indicator: { position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: radii.pill, backgroundColor: colors.text },
  option: { flex: 1, minHeight: 44, paddingHorizontal: spacing.xs, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  label: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 14 },
});
