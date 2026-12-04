import { AppText, GlassBackground, GlassIconButton, StepDots } from '@/components/glass';
import { SCREEN_GUTTER, spacing } from '@/constants/theme';
import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type AuthCardLayoutProps = {
  /** 大見出し（ログイン・新規登録など）。centered のときは中央の見出しになる */
  title?: string;
  /** 見出しの下の説明（1 行に収める） */
  subtitle?: string;
  /** 新規登録の流れの位置（0 始まり・全 3 ステップ） */
  step?: number;
  onBack?: () => void;
  /** 中身を上下中央に置く（メール確認・はじめの画面） */
  centered?: boolean;
  children?: ReactNode;
  /** 画面下に固定する操作（主ボタンは 1 つ） */
  footer: ReactNode;
};

/**
 * 認証まわりの画面の枠（モック SignIn / SignUp / Verify / Welcome）。
 * 上: 戻る＋ステップ、中: 見出しと入力欄（スクロール）、下: 固定の操作。
 * キーボードが出たら KeyboardAvoidingView で下の操作ごと押し上げ、
 * 入力欄はスクロールの中に置くので、フォーカス中の欄と主ボタンが両方見える。
 */
export function AuthCardLayout({ title, subtitle, step, onBack, centered = false, children, footer }: AuthCardLayoutProps) {
  const hasHeader = onBack !== undefined || step !== undefined;

  return (
    <GlassBackground variant="auth">
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.fill} edges={['top', 'bottom', 'left', 'right']}>
        <KeyboardAvoidingView
          style={styles.fill}
          // iOS は余白で押し上げる。Android は softwareKeyboardLayoutMode が pan のため、高さを縮めて下の操作を見せる
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.column}>
            {hasHeader && (
              <View style={styles.header}>
                <View style={styles.side}>
                  {onBack && <GlassIconButton accessibilityLabel="戻る" name="back" onPress={onBack} />}
                </View>
                {step !== undefined && <StepDots count={3} current={step} />}
                <View style={styles.side} />
              </View>
            )}
            <ScrollView
              style={styles.fill}
              contentContainerStyle={[styles.content, centered && styles.centered]}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
              showsVerticalScrollIndicator={false}
            >
              {title && !centered && (
                <View style={styles.heading}>
                  <AppText variant="display">{title}</AppText>
                  {subtitle && <AppText tone="secondary">{subtitle}</AppText>}
                </View>
              )}
              {children}
            </ScrollView>
            <View style={styles.footer}>{footer}</View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  column: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    height: 44, marginTop: spacing.xs, paddingHorizontal: SCREEN_GUTTER,
  },
  side: { width: 44 },
  content: {
    flexGrow: 1, paddingHorizontal: SCREEN_GUTTER, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: spacing.lg,
  },
  centered: { justifyContent: 'center', paddingTop: 0 },
  heading: { gap: spacing.xs },
  // 主ボタンの下に文字ボタンを 8 空けて置く
  footer: { gap: spacing.xs, paddingHorizontal: SCREEN_GUTTER, paddingTop: spacing.xs, paddingBottom: spacing.sm },
});

/** 入力欄のまとまり（欄どうしの間は 24） */
export function AuthFields({ children }: { children: ReactNode }) {
  return <View style={fieldStyles.fields}>{children}</View>;
}

const fieldStyles = StyleSheet.create({
  fields: { gap: spacing.md },
});
