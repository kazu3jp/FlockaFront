import { GlassBackground, GlassIconButton, GlassSurface, StepDots } from '@/components/glass';
import { colors, fonts, spacing } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type AuthCardLayoutProps = {
  title?: string;
  subtitle?: string;
  icon?: 'mail-outline';
  step?: number;
  onBack?: () => void;
  children?: ReactNode;
  footer: ReactNode;
};

export function AuthCardLayout({ title, subtitle, icon, step, onBack, children, footer }: AuthCardLayoutProps) {
  return (
    <GlassBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          contentContainerStyle={styles.content}
          automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          keyboardShouldPersistTaps="handled"
        >
          {(onBack || step !== undefined) && (
            <View style={styles.header}>
              {onBack && (
                <GlassIconButton
                  accessibilityLabel="戻る"
                  icon={<Ionicons name="arrow-back" size={20} color={colors.text} />}
                  onPress={onBack}
                />
              )}
              {step !== undefined && <StepDots count={3} current={step} style={styles.steps} />}
            </View>
          )}
          <View style={[styles.body, (!title || icon) && styles.centered]}>
            {icon && (
              <GlassSurface radius={36} style={styles.icon}>
                <Ionicons name={icon} size={32} color={colors.text} />
              </GlassSurface>
            )}
            {title && (
              <Text accessibilityRole="header" style={[styles.title, icon && styles.centeredTitle]}>{title}</Text>
            )}
            {subtitle && <Text style={[styles.subtitle, icon && styles.centeredText]}>{subtitle}</Text>}
            {children}
          </View>
          <View style={styles.footer}>{footer}</View>
        </ScrollView>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: {
    flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center',
    paddingHorizontal: spacing.md, paddingTop: spacing.xs, paddingBottom: spacing.lg, gap: spacing.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  steps: { marginLeft: 'auto' },
  body: { flexGrow: 1, gap: spacing.sm },
  centered: { justifyContent: 'center' },
  title: { fontFamily: fonts.bold, color: colors.text, fontSize: 28 },
  centeredTitle: { textAlign: 'center', fontSize: 22 },
  subtitle: { fontFamily: fonts.regular, color: colors.secondaryText, fontSize: 15 },
  centeredText: { textAlign: 'center' },
  icon: {
    alignSelf: 'center', width: 72, height: 72, borderRadius: 36,
    alignItems: 'center', justifyContent: 'center',
  },
  footer: { gap: 12 },
});
