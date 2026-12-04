import { AuthError, authError, useAuthSubmission } from '@/components/auth/AuthForm';
import { AppText, GlassSurface, Icon, TextButton } from '@/components/glass';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { shadows, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/utils/api';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

/** 認証メールを再送できるようになるまでの時間 */
const COOLDOWN_MS = 60_000;

export default function SignUpAuth() {
  const { user, logout } = useAuth();
  // 登録・ログインから、メールアドレスと送った時刻を受け取る（登録直後から 60 秒は再送しない）
  const { email: enteredEmail, sentAt } = useLocalSearchParams<{ email?: string; sentAt?: string }>();
  const email = enteredEmail ?? user?.email;
  const nextSendAt = useRef(sentAt && Number.isFinite(Number(sentAt))
    ? Math.min(Number(sentAt), Date.now()) + COOLDOWN_MS : 0);
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((nextSendAt.current - Date.now()) / 1000)));
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const { loading, submit } = useAuthSubmission();
  const [action, setAction] = useState<'resend' | 'sign-up'>();

  // 再送の待ち時間のカウントダウン（時刻から数え直すので、裏に回っても狂わない）
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds(Math.max(0, Math.ceil((nextSendAt.current - Date.now()) / 1000))), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const handleResend = () => submit(async () => {
    if (!email || Date.now() < nextSendAt.current) return;
    setError(undefined);
    setSent(false);
    setAction('resend');
    try {
      await apiClient.resendVerificationEmail(email);
      nextSendAt.current = Date.now() + COOLDOWN_MS;
      setSeconds(COOLDOWN_MS / 1000);
      setSent(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (cause) {
      setError(authError(cause, '確認メールを再送できませんでした。時間をおいて再試行してください。'));
    }
  });

  const handleLogoutAndSignup = () => submit(async () => {
    setAction('sign-up');
    if (user) await logout();
    router.replace('/sign-up');
  });

  const cooling = seconds > 0;
  const resendLabel = cooling ? `再送まで ${formatSeconds(seconds)}` : '認証メールを再送';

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
            loading={loading && action === 'resend'}
            disabled={loading || !email || cooling}
          />
          <TextButton
            label="ログインへ"
            tone="muted"
            disabled={loading}
            onPress={() => router.replace({ pathname: '/sign-in', params: email ? { email } : {} })}
          />
          <TextButton
            label="別のメールアドレスで登録"
            tone="muted"
            onPress={handleLogoutAndSignup}
            loading={loading && action === 'sign-up'}
            disabled={loading}
          />
        </>
      }
    >
      <View style={styles.center}>
        <GlassSurface radius={48} style={styles.icon}>
          <Icon name="mail" size={36} strokeWidth={1.4} />
        </GlassSurface>
        <View style={styles.texts}>
          <AppText variant="title" style={styles.centerText}>メールを確認</AppText>
          {email
            ? <AppText tone="secondary" style={styles.centerText} numberOfLines={1}>{email}</AppText>
            : <AppText tone="secondary" style={styles.centerText}>新規登録画面でメールアドレスを入力してください</AppText>}
          <AppText variant="caption" tone="muted" style={styles.centerText}>
            {sent ? '認証メールを送りました。メールボックスを確認してください' : '届いたリンクを開くと登録が完了します'}
          </AppText>
        </View>
        {error && <AuthError message={error} />}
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
