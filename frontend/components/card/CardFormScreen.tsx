import { GlassBackground, GlassIconButton, StepDots } from '@/components/glass';
import { colors, fonts, spacing } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, type ReactNode } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function CardFormScreen({ title, step, thumbnail, children, footer, busy }: {
  title?: string;
  step?: number;
  thumbnail?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  busy?: boolean;
}) {
  useFocusEffect(useCallback(() => {
    if (!busy || Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [busy]));

  return (
    <GlassBackground>
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !busy }} />
      <SafeAreaView style={styles.fill}>
        <View style={styles.header}>
          <GlassIconButton
            accessibilityLabel={step === 0 ? '閉じる' : '戻る'}
            icon={<Ionicons name={step === 0 ? 'close' : 'chevron-back'} size={22} color={colors.text} />}
            disabled={busy}
            onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/my-page')}
          />
          {step !== undefined && <StepDots count={4} current={step} />}
          <View style={styles.headerSpacer} />
        </View>
        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={styles.content}>
            {title && (
              <View style={styles.titleRow}>
                {thumbnail}
                <Text accessibilityRole="header" style={styles.title}>{title}</Text>
              </View>
            )}
            {children}
            {footer && <View style={styles.footer}>{footer}</View>}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerSpacer: { width: 44 },
  content: { flexGrow: 1, padding: spacing.md, gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  title: { color: colors.text, fontFamily: fonts.bold, fontSize: 28, flexShrink: 1 },
  footer: { marginTop: 'auto' },
});
