import { AuthError, AuthField, authError, useAuthSubmission } from '@/components/auth/AuthForm';
import { usePendingResetEmail } from '@/components/auth/resetEmail';
import { PrimaryButton, SecondaryButton, TextButton } from '@/components/glass';
import { AuthCardLayout, AuthFields } from '@/components/layout/AuthCardLayout';
import { spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { isValidEmail } from '@/utils/validation';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type TextInput } from 'react-native';

export default function SignIn() {
  // 登録・パスワード再設定から来たときは、そのメールアドレスを入れておく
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
          <TextButton label="新規登録はこちら" disabled={loading} onPress={() => router.navigate('/sign-up')} />
        </>
      }
    >
      <AuthFields>
        <AuthField
          label="メールアドレス"
          placeholder="name@example.com"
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
        <View>
          <AuthField
            label="パスワード"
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
          <TextButton
            label="パスワードを忘れた"
            tone="muted"
            style={styles.forgot}
            disabled={loading}
            onPress={() => router.push({ pathname: '/forgot-password', params: { email: email.trim() } })}
          />
        </View>
        {error?.field === 'form' && <AuthError message={error.message} />}
      </AuthFields>
    </AuthCardLayout>
  );
}

const styles = StyleSheet.create({
  // 入力欄の右端に文字をそろえる（文字ボタンの左右の余白 8 を打ち消す）
  forgot: { alignSelf: 'flex-end', marginRight: -spacing.xs },
});
