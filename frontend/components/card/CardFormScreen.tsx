import { AppText, GlassBackground, GlassIconButton, StepDots } from '@/components/glass';
import { colors, SCREEN_GUTTER, spacing } from '@/constants/theme';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, type ReactNode } from 'react';
import { KeyboardAvoidingArea } from '@/components/layout/KeyboardAvoidingArea';
import { BackHandler, Platform, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/** 作成の手順の数（写真 → 名前・ひとこと → リンク → 確認） */
export const CARD_FORM_STEPS = 4;

/** 戻る（作成の最初の手順では閉じる）。前の画面が無いときはマイページへ */
function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/(tabs)/my-page');
}

/**
 * 作成・編集の上の行。左に丸い戻る／閉じる、中央に手順のドット（モック CreatePhoto.dc.html）。
 * floating は写真の上に置くとき（確認画面）で、ドットをすりガラスのピルに載せる。
 */
export function CardFormHeader({ step, busy, floating = false, style }: {
  step?: number;
  busy?: boolean;
  floating?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const isFirst = step === 0;
  return (
    <View style={[styles.header, style]}>
      <GlassIconButton
        accessibilityLabel={isFirst ? '閉じる' : '戻る'}
        name={isFirst ? 'close' : 'back'}
        disabled={busy}
        onPress={leave}
      />
      {step !== undefined && (
        <StepDots progress count={CARD_FORM_STEPS} current={step} style={floating ? styles.floatingDots : undefined} />
      )}
      <View style={styles.headerSpacer} />
    </View>
  );
}

/** 写真の準備・送信中は、Android の戻るも止める（スワイプで戻るは Stack.Screen の gestureEnabled で止める） */
export function useBlockBack(busy?: boolean) {
  useFocusEffect(useCallback(() => {
    if (!busy || Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [busy]));
}

/**
 * 作成・編集の画面の枠。上の行、見出し 28/700（左に写真の小さな見本を置ける）、中身、下に主ボタン。
 * 主ボタンは中身が短くても画面の下に付く。キーボードが出たときは中身ごと上に逃げる。
 */
export function CardFormScreen({ title, step, thumbnail, children, footer, busy }: {
  title?: string;
  step?: number;
  /** 見出しの左に置く写真の小さな見本 */
  thumbnail?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** 保存中は戻る・スワイプで戻るを止める */
  busy?: boolean;
}) {
  useBlockBack(busy);

  return (
    <GlassBackground variant="create">
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !busy }} />
      <SafeAreaView style={styles.fill}>
        <CardFormHeader step={step} busy={busy} />
        <KeyboardAvoidingArea style={styles.fill}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={styles.content}>
            {title && (
              <View style={styles.titleRow}>
                {thumbnail}
                <AppText variant="display" style={styles.title}>{title}</AppText>
              </View>
            )}
            <View style={styles.body}>{children}</View>
            {footer && <View style={styles.footer}>{footer}</View>}
          </ScrollView>
        </KeyboardAvoidingArea>
      </SafeAreaView>
    </GlassBackground>
  );
}


const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: {
    paddingHorizontal: SCREEN_GUTTER,
    paddingTop: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerSpacer: { width: 44 },
  floatingDots: { height: 28, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.glass },
  content: {
    flexGrow: 1,
    paddingHorizontal: SCREEN_GUTTER,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { flexShrink: 1 },
  body: { marginTop: spacing.md, gap: spacing.md },
  footer: { marginTop: 'auto', paddingTop: spacing.lg, gap: spacing.xs },
});
