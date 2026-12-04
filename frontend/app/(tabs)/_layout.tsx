import { GlassSurface, Icon } from '@/components/glass';
import { colors, fonts, radii, shadows, TAB_BAR } from '@/constants/theme';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { PlatformPressable } from '@react-navigation/elements';
import { useLinkBuilder } from '@react-navigation/native';
import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

const tabs = [
  { name: 'correction', title: 'アルバム', icon: 'album' },
  { name: 'home', title: '交換', icon: 'exchange' },
  { name: 'my-page', title: 'マイページ', icon: 'person' },
] as const;

/**
 * 浮いたタブバー（モック Main.dc.html の nav）。下から 28、左右 24、高さ 64、すりガラス。
 * 選択中は黒いピル＋白いアイコン＋ラベル、ほかはグレーのアイコンだけ。
 * 画面の中身はタブバーの下まで伸びるので、スクロールの下端に TAB_BAR_SPACE を空ける。
 */

export const unstable_settings = { initialRouteName: 'home' };

function FloatingTabBar({ state, navigation, insets }: BottomTabBarProps) {
  const { buildHref } = useLinkBuilder();

  return (
    <View pointerEvents="box-none" style={[styles.container, { bottom: Math.max(TAB_BAR.bottom, insets.bottom + 8) }]}>
      <GlassSurface radius={32} intensity={30} style={styles.bar}>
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
              <Icon
                name={icon}
                size={selected ? 20 : 22}
                color={selected ? colors.white : colors.mutedText}
                strokeWidth={selected ? 1.8 : 1.6}
              />
              {selected && <Text numberOfLines={1} style={styles.label}>{title}</Text>}
            </PlatformPressable>
          );
        })}
      </GlassSurface>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      initialRouteName="home"
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
      tabBar={(props) => <FloatingTabBar {...props} />}>
      {tabs.map(({ name, title }) => <Tabs.Screen key={name} name={name} options={{ title }} />)}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', left: TAB_BAR.side, right: TAB_BAR.side },
  bar: {
    ...shadows.floating,
    height: TAB_BAR.height,
    padding: 8,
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
    gap: 8,
  },
  selected: { paddingHorizontal: 20, backgroundColor: colors.text },
  label: { color: colors.white, fontFamily: fonts.bold, fontSize: 13, flexShrink: 1 },
});
