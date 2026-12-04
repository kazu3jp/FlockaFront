import { AuthError, AuthField, authError, useAuthSubmission } from '@/components/auth/AuthForm';
import { useAuth } from '@/contexts/AuthContext';
import { usePendingResetEmail } from '@/components/auth/resetEmail';
import type { TextInput } from 'react-native';
import { PrimaryButton, SecondaryButton } from '@/components/glass';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { isValidEmail } from '@/utils/validation';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

export default function SignIn() {
  const { email: initialEmail } = useLocalSearchParams<{ email?: string }>();
  const [enteredEmail, setEmail] = useState<string>();
  const pendingEmail = usePendingResetEmail();
  const email = enteredEmail ?? initialEmail ?? pendingEmail;
  const { login } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<{ field: 'email' | 'password' | 'form'; message: string }>();
  const [needsVerification, setNeedsVerification] = useState(false);
  const passwordRef = useRef<TextInput>(null);
  const { loading, submit } = useAuthSubmission();

  useEffect(() => {
    if (initialEmail !== undefined) setEmail(initialEmail);
  }, [initialEmail]);

  const handleSubmit = () => submit(async () => {
    const address = email.trim();
    setError(undefined);
    setNeedsVerification(false);
    if (!isValidEmail(address)) {
      setError({ field: 'email', message: '有効なメールアドレスを入力してください。' });
      return;
    }
    if (!password.trim()) {
      setError({ field: 'password', message: 'パスワードを入力してください。' });
      return;
    }

    try {
      const user = await login(address, password);
      if (user.email_verified) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        router.replace('/(tabs)/home');
        return;
      }
      router.replace({ pathname: '/sign-up-auth', params: { email: address } });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message.toLowerCase() : '';
      if (/verify your email|email not verified|email_not_verified/.test(message)) {
        setError({ field: 'email', message: 'メールアドレスの確認を完了してからログインしてください。' });
        setNeedsVerification(true);
      } else if (/invalid email or password|invalid password|user not found|invalid_email_or_password/.test(message)) {
        setError({ field: 'password', message: 'メールアドレスまたはパスワードを確認し、未登録の場合は新規登録してください。' });
      } else {
        setError({ field: 'form', message: authError(cause, 'ログインできませんでした。時間をおいて再試行してください。') });
      }
    }
  });

  return (
    <AuthCardLayout
      title="ログイン"
      onBack={() => router.canGoBack() ? router.back() : router.replace('/')}
      footer={
        <>
          <PrimaryButton label="ログイン" onPress={handleSubmit} loading={loading} />
          <SecondaryButton label="新規登録はこちら" onPress={() => router.navigate('/sign-up')} disabled={loading} />
        </>
      }
    >
      <AuthField
        label="メールアドレス"
        placeholder="sample@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        value={email}
        onChangeText={(value) => {
          setEmail(value);
          setError(undefined);
          setNeedsVerification(false);
        }}
        editable={!loading}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={error?.field === 'email' ? error.message : undefined}
      />
      {needsVerification && (
        <SecondaryButton label="メール確認へ" onPress={() => router.replace({ pathname: '/sign-up-auth', params: { email: email.trim() } })} />
      )}
      <AuthField
        label="パスワード"
        placeholder="パスワードを入力"
        password
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        inputRef={passwordRef}
        value={password}
        onChangeText={(value) => {
          setPassword(value);
          setError(undefined);
          setNeedsVerification(false);
        }}
        editable={!loading}
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
        error={error?.field === 'password' ? error.message : undefined}
      />
      {error?.field === 'form' && <AuthError message={error.message} />}
      <SecondaryButton
        label="パスワードを忘れた"
        style={{ alignSelf: 'flex-end' }}
        onPress={() => router.push({ pathname: '/forgot-password', params: { email: email.trim() } })}
        disabled={loading}
      />
    </AuthCardLayout>
  );
}
