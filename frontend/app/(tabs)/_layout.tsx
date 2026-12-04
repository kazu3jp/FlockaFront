import { GlassSurface } from '@/components/glass';
import { colors, fonts, radii, shadows, spacing } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import { useLinkBuilder } from '@react-navigation/native';
import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAB_BAR_HEIGHT = 64;
const TAB_BAR_BOTTOM = 28;

const tabs = [
  { name: 'correction', title: 'アルバム', icon: 'albums-outline' },
  { name: 'home', title: '交換', icon: 'swap-horizontal-outline' },
  { name: 'my-page', title: 'マイページ', icon: 'person-circle-outline' },
] as const;

export const unstable_settings = { initialRouteName: 'home' };

function FloatingTabBar({ state, navigation, insets }: BottomTabBarProps) {
  const { buildHref } = useLinkBuilder();

  return (
    <View pointerEvents="box-none" style={[styles.container, { bottom: Math.max(TAB_BAR_BOTTOM, insets.bottom) }]}>
      <GlassSurface radius={radii.pill} style={styles.bar}>
        {tabs.map(({ name, title, icon }) => {
          const route = state.routes.find((item) => item.name === name);
          if (!route) return null;

          const selected = state.routes[state.index]?.key === route.key;
          return (
            <PlatformPressable
              key={route.key}
              href={buildHref(route.name, route.params)}
              accessibilityRole="tab"
              accessibilityLabel={title}
              accessibilityState={{ selected }}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!selected && !event.defaultPrevented) navigation.navigate(route.name, route.params);
              }}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
              style={[styles.tab, selected && styles.selected]}>
              <Ionicons name={icon} size={22} color={selected ? colors.white : colors.mutedText} />
              {selected && <Text numberOfLines={1} style={styles.label}>{title}</Text>}
            </PlatformPressable>
          );
        })}
      </GlassSurface>
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      initialRouteName="home"
      screenOptions={{
        headerShown: false,
        sceneStyle: {
          backgroundColor: colors.background,
          paddingBottom: TAB_BAR_HEIGHT + Math.max(TAB_BAR_BOTTOM, insets.bottom),
        },
      }}
      tabBar={(props) => <FloatingTabBar {...props} />}>
      {tabs.map(({ name, title }) => <Tabs.Screen key={name} name={name} options={{ title }} />)}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: spacing.md, right: spacing.md },
  bar: {
    ...shadows.floating,
    height: TAB_BAR_HEIGHT,
    paddingHorizontal: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tab: {
    minWidth: 48,
    height: 48,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  selected: { paddingHorizontal: spacing.sm, backgroundColor: colors.text },
  label: { color: colors.white, fontFamily: fonts.bold, fontSize: 13, flexShrink: 1 },
});
