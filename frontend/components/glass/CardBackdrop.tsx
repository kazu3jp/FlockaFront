import { colors } from '@/constants/theme';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

/**
 * 名刺の画像を大きくぼかして地に薄く敷く（モックの「名刺から取った色」）。
 * 地の白（#F6F8FA）で灰色のぼかしの円を隠してから、名刺を低い不透明度で重ねる。
 * 色の濃い名刺でも画面がくすんだ灰色にならず、名刺の色がほのかに分かる程度にとどめる。
 * GlassBackground の中、中身より前に置く。
 */
export function CardBackdrop({ uri, opacity = 0.12 }: { uri?: string | null; opacity?: number }) {
  if (!uri) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.base]} aria-hidden>
      <Image
        // 名刺が替わったら作り直す（MeishiCard と同じく、Android で A → B → A と替えると描かれないことがある）
        key={uri}
        source={{ uri }}
        style={[StyleSheet.absoluteFill, styles.image, { opacity }]}
        contentFit="cover"
        blurRadius={40}
        cachePolicy="memory-disk"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: colors.background, overflow: 'hidden' },
  // ぼかすと画像の端が透けて明るい縁が出る（Web）ので、少し大きくして端を画面の外に出す
  image: { transform: [{ scale: 1.3 }] },
});
