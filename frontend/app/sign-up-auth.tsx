import { AuthError, authError, useAuthSubmission } from '@/components/auth/AuthForm';
import { PrimaryButton, SecondaryButton } from '@/components/glass';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { colors } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/utils/api';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

const cooldownMs = 60_000;

export default function SignUpAuth() {
  const { user, logout } = useAuth();
  const { email: enteredEmail, sentAt } = useLocalSearchParams<{ email?: string; sentAt?: string }>();
  const email = enteredEmail ?? user?.email;
  const nextSendAt = useRef(sentAt && Number.isFinite(Number(sentAt))
    ? Math.min(Number(sentAt), Date.now()) + cooldownMs : 0);
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.ceil((nextSendAt.current - Date.now()) / 1000)));
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  const { loading, submit } = useAuthSubmission();
  const [action, setAction] = useState<'resend' | 'sign-up'>();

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
      nextSendAt.current = Date.now() + cooldownMs;
      setSeconds(cooldownMs / 1000);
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

  return (
    <AuthCardLayout
      title="メールを確認"
      step={1}
      icon="mail-outline"
      subtitle={email ? `${email}\n届いたメールのリンクを開いて、認証を完了してください。` : '新規登録画面でメールアドレスを入力してください。'}
      footer={
        <>
          <PrimaryButton
            label={seconds > 0 ? `再送まであと ${seconds} 秒` : '認証メールを再送する'}
            onPress={handleResend}
            loading={loading && action === 'resend'}
            disabled={loading || !email || seconds > 0}
          />
          <SecondaryButton
            label="別のメールアドレスで登録"
            onPress={handleLogoutAndSignup}
            loading={loading && action === 'sign-up'}
            disabled={loading}
          />
          <SecondaryButton
            label="ログインへ"
            onPress={() => router.replace({ pathname: '/sign-in', params: { email } })}
            disabled={loading}
          />
        </>
      }
    >
      {sent && <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>認証が必要な場合は確認メールが届きます。</Text>}
      {error && <AuthError message={error} />}
    </AuthCardLayout>
  );
}
