import { AppText, GlassSurface, Icon, TextButton } from '@/components/glass';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { shadows, spacing } from '@/constants/theme';
import { Alert, StyleSheet, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { confirmAlert } from '@/utils/alert';
import { apiClient } from '@/utils/api';
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

/** 認証メールを再送できるようになるまでの秒数 */
const COOLDOWN_SECONDS = 60;

export default function SignUpAuth() {
  const { user, logout } = useAuth();
  const { email: enteredEmail } = useLocalSearchParams<{ email?: string }>();
  const email = user?.email ?? enteredEmail;
  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  // 再送クールダウンのカウントダウン（1秒ごとに1減らし、0で止まる）
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setTimeout(() => setCooldownSeconds((s) => Math.max(s - 1, 0)), 1000);
    return () => clearTimeout(timer);
  }, [cooldownSeconds]);

  const handleResend = async () => {
    if (!email) {
      confirmAlert({
        title: 'ユーザー情報がありません',
        message: 'サインアップ画面からメールアドレスを入力してください。',
        confirmText: 'サインアップへ',
        destructive: false,
        onConfirm: () => router.push('/sign-up'),
      });
      return;
    }

    if (cooldownSeconds > 0) {
      Alert.alert('お待ちください', `認証メールはあと ${cooldownSeconds} 秒後に再送可能です。`);
      return;
    }

    try {
      setLoading(true);
      await apiClient.resendVerificationEmail(email);
      Alert.alert('送信受付', '認証が必要な場合はメールが届きます。メールボックスを確認してください。');
      setCooldownSeconds(COOLDOWN_SECONDS);
    } catch (error) {
      console.error('Resend verification failed:', error);
      Alert.alert('送信失敗', '認証メールの再送に失敗しました。時間をおいて再度お試しください。');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoutAndSignup = async () => {
    try {
      setLoggingOut(true);
      await logout();
      router.replace('/sign-up');
    } catch (error) {
      console.error('Logout error:', error);
      Alert.alert('エラー', 'ログアウトに失敗しました。');
    } finally {
      setLoggingOut(false);
    }
  };

  const cooling = cooldownSeconds > 0;
  const resendLabel = cooling ? `再送まで ${formatSeconds(cooldownSeconds)}` : '認証メールを再送';

  // 再送は待ち時間つきの文字ボタン。主ボタンは置かない（メールアプリを開く手段が OS ごとに無いため）
  return (
    <AuthCardLayout
      centered
      step={1}
      onBack={() => router.replace('/')}
      footer={
        <>
          <TextButton
            label={resendLabel}
            accessibilityHint="届いていないときに、認証メールをもう一度送ります"
            onPress={handleResend}
            loading={loading}
            disabled={cooling}
          />
          <TextButton label="別のメールアドレスで登録" tone="muted" onPress={handleLogoutAndSignup} loading={loggingOut} />
        </>
      }
    >
      <View style={styles.center}>
        <GlassSurface radius={48} style={styles.icon}>
          <Icon name="mail" size={36} strokeWidth={1.4} />
        </GlassSurface>
        <View style={styles.texts}>
          <AppText variant="title" style={styles.centerText}>メールを確認</AppText>
          {email && <AppText tone="secondary" style={styles.centerText} numberOfLines={1}>{email}</AppText>}
          <AppText variant="caption" tone="muted" style={styles.centerText}>届いたリンクを開くと登録が完了します</AppText>
        </View>
      </View>
    </AuthCardLayout>
  );
}

/** 秒を「0:48」の形にする */
function formatSeconds(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', gap: spacing.md },
  icon: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center', ...shadows.floating },
  texts: { alignItems: 'center', gap: spacing.xs },
  centerText: { textAlign: 'center' },
});
