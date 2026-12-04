import { MeishiCard, type MeishiCardSize } from '@/components/glass';
import type { ImageProps } from 'expo-image';
import type { StyleProp, ViewStyle } from 'react-native';

/**
 * 親の幅いっぱいの名刺画像（91:55）。中身は MeishiCard。
 * 新しく書く画面では MeishiCard を直接使う。
 */
export function CardPhoto({ uri, fallbackSource, size = 'lg', style }: {
  uri?: string | null;
  fallbackSource?: ImageProps['source'];
  size?: MeishiCardSize;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <MeishiCard
      uri={uri}
      source={uri ? undefined : fallbackSource}
      size={size}
      width="fill"
      accessibilityLabel="名刺画像"
      style={style}
    />
  );
}
