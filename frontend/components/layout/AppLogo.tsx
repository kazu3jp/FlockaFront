import { AppText, MeishiCard } from '@/components/glass';
import { spacing } from '@/constants/theme';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

/** はじめの画面で重ねる見本の名刺（scripts/sample-cards から持ってきたもの） */
const SAMPLE_CARDS = {
  front: require('@/assets/images/welcome/hanako-photo.jpg'),
  left: require('@/assets/images/welcome/sakura.jpg'),
  right: require('@/assets/images/welcome/ren-ui.jpg'),
};

/** 名刺の束の幅は、画面の中身の幅（最大 480 − 左右 24）に合わせる */
const MAX_CONTENT_WIDTH = 480 - spacing.md * 2;

/**
 * はじめの画面のロゴ（モック Welcome.dc.html）。
 * 傾けた名刺を 3 枚重ね、下の操作の上に「Flocka」。名刺アプリだと一目で分かるようにする。
 */
export function AppLogo() {
  const { width: windowWidth } = useWindowDimensions();
  const width = Math.min(windowWidth - spacing.md * 2, MAX_CONTENT_WIDTH);
  // モックの 342px 幅での配置（奥 270px・手前 282px）を比率で写す
  const backWidth = Math.round(width * 0.79);
  const frontWidth = Math.round(width * 0.82);
  const stackHeight = Math.round(width * 0.82);

  return (
    <View style={styles.brand}>
      <View style={styles.hero}>
        <View aria-hidden style={[styles.stack, { width, height: stackHeight }]}>
          <MeishiCard
            source={SAMPLE_CARDS.left}
            width={backWidth}
            accessibilityLabel="見本の名刺"
            style={[styles.card, { left: width * 0.02, top: 0, transform: [{ rotate: '-10deg' }] }]}
          />
          <MeishiCard
            source={SAMPLE_CARDS.right}
            width={backWidth}
            accessibilityLabel="見本の名刺"
            style={[styles.card, { right: 0, top: width * 0.12, transform: [{ rotate: '7deg' }] }]}
          />
          <MeishiCard
            source={SAMPLE_CARDS.front}
            width={frontWidth}
            priority="high"
            accessibilityLabel="見本の名刺"
            style={[styles.card, { left: width * 0.09, bottom: width * 0.04, transform: [{ rotate: '-2deg' }] }]}
          />
        </View>
      </View>
      <AppText variant="display" accessibilityRole="header" style={styles.wordmark}>Flocka</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  // 名刺の束は残りの高さの中央、「Flocka」は下の操作のすぐ上（間は 32）
  brand: { flex: 1, alignItems: 'center' },
  // 束を少し下げ、モックのように「Flocka」寄りに置く
  hero: { flex: 1, justifyContent: 'center', paddingTop: spacing.xl * 2 },
  stack: { position: 'relative' },
  card: { position: 'absolute' },
  wordmark: { letterSpacing: 1 },
});
