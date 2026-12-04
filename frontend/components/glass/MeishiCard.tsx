import { CARD_ASPECT_RATIO } from '@/constants/card';
import { colors, radii, shadows, type as typeScale } from '@/constants/theme';
import { Image, type ImageProps } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

export type MeishiCardSize = 'lg' | 'md' | 'sm' | 'xs';

const sizes = {
  lg: { width: 326, radius: radii.card, shadow: shadows.card, label: 11, inset: 22 },
  md: { width: 160, radius: radii.cardMd, shadow: shadows.cardSmall, label: 8, inset: 12 },
  sm: { width: 96, radius: radii.cardSm, shadow: null, label: 0, inset: 0 },
  // 「○○の名刺で交換」などに添える極小の見本（26×16 前後）
  xs: { width: 26, radius: radii.cardXs, shadow: null, label: 0, inset: 0 },
} as const;

export type MeishiCardProps = {
  /** 画像の URL（apiClient.resolveCardImageUrl で解決したもの） */
  uri?: string | null;
  /** ローカル画像など、uri 以外の画像 */
  source?: ImageProps['source'];
  /** lg: 主役（角丸22）/ md: 一覧（角丸12）/ sm: サムネイル（角丸6）/ xs: 極小の見本（角丸3） */
  size?: MeishiCardSize;
  /** 幅。'fill' で親の幅いっぱい。高さは 91:55 から決まる */
  width?: number | 'fill';
  /** 影を付けるか（sm は既定で無し） */
  shadow?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  /** 名刺の上に重ねるもの（タグなど） */
  children?: ReactNode;
  /** 一覧で先に読み込む画像は 'high' */
  priority?: ImageProps['priority'];
  /** 画像が出るときのフェード（ms）。動きを減らす設定では 0 を渡す */
  transition?: number;
};

/**
 * 名刺。91:55、角丸と影だけで見せ、枠線は付けない。
 * 画像が無い・読み込み中は、淡いグラデーションに「FLOCKA」の極小ラベルを出す。
 */
export const MeishiCard = memo(function MeishiCard({
  uri,
  source,
  size = 'lg',
  width,
  shadow,
  accessibilityLabel = '名刺',
  style,
  children,
  priority,
  transition = 180,
}: MeishiCardProps) {
  const spec = sizes[size];
  const imageSource = source ?? (uri ? { uri } : null);
  // 読み込めた・失敗した画像を「どの画像か」で覚える。真偽値だと、別の名刺に切り替えたときに
  // 前の画像の「読み込めた」が残り、新しい画像が出るまでプレースホルダーも出ない
  const sourceKey = imageSource === null ? null
    : typeof imageSource === 'object' && 'uri' in imageSource ? String(imageSource.uri) : String(imageSource);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const loaded = sourceKey !== null && loadedKey === sourceKey;
  const showImage = sourceKey !== null && failedKey !== sourceKey;
  const resolvedWidth = width === 'fill' ? '100%' : width ?? spec.width;
  const hasShadow = shadow ?? spec.shadow !== null;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={[
        { width: resolvedWidth, aspectRatio: CARD_ASPECT_RATIO, borderRadius: spec.radius, backgroundColor: colors.cardFrom },
        hasShadow && (spec.shadow ?? shadows.cardSmall),
        style,
      ]}>
      <View style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: spec.radius }]}>
        {(!showImage || !loaded) && <MeishiPlaceholder size={size} />}
        {showImage && (
          <Image
            // Android の expo-image は、同じ画像の表示で A → B → A と画像を替えると何も描かなくなることがある
            // （詳細画面が開いたまま別の名刺に替わったとき）。画像ごとに作り直す
            key={sourceKey ?? undefined}
            source={imageSource}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={sourceKey ?? undefined}
            transition={transition}
            priority={priority}
            onLoad={() => setLoadedKey(sourceKey)}
            onError={() => setFailedKey(sourceKey)}
          />
        )}
      </View>
      {children}
    </View>
  );
});

/**
 * 名刺の左上に重ねる小さな黒いラベル（高さ 16・角丸 8・10/700・黒 78%）。
 * MeishiCard の children に入れると左上に置かれる。
 */
export function CardTag({ label, style }: { label: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.tag, style]}>
      <Text numberOfLines={1} style={styles.tagLabel}>{label}</Text>
    </View>
  );
}

/** 名刺の形の上品なプレースホルダー（読み込み中・画像なし） */
export function MeishiPlaceholder({ size = 'lg' }: { size?: MeishiCardSize }) {
  const spec = sizes[size];
  return (
    <LinearGradient
      colors={[colors.cardFrom, colors.cardTo]}
      start={{ x: 0.15, y: 0 }}
      end={{ x: 0.85, y: 1 }}
      style={StyleSheet.absoluteFill}>
      {spec.label > 0 && (
        <Text
          style={[
            styles.label,
            { fontSize: spec.label, letterSpacing: spec.label * 0.27, top: spec.inset, left: spec.inset + 2 },
          ]}>
          FLOCKA
        </Text>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  tag: {
    position: 'absolute', top: 8, left: 8, maxWidth: '80%',
    height: 16, borderRadius: 8, paddingHorizontal: 6, justifyContent: 'center',
    backgroundColor: colors.cardTag,
  },
  tagLabel: typeScale.tag,
  label: { ...typeScale.label, position: 'absolute', lineHeight: undefined, color: 'rgba(74,74,82,0.55)' },
});
