import { AuthError, AuthField, authError, useAuthSubmission } from '@/components/auth/AuthForm';
import { AppText, PrimaryButton, TextButton } from '@/components/glass';
import { AuthCardLayout, AuthFields } from '@/components/layout/AuthCardLayout';
import { spacing } from '@/constants/theme';
import { apiClient } from '@/utils/api';
import { isPasswordLongEnough, isValidEmail } from '@/utils/validation';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, type TextInput } from 'react-native';

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<{ field: 'email' | 'password' | 'form'; message: string }>();
  const passwordRef = useRef<TextInput>(null);
  const { loading, submit } = useAuthSubmission();

  const handleSubmit = () => submit(async () => {
    const address = email.trim();
    setError(undefined);
    if (!isValidEmail(address)) {
      setError({ field: 'email', message: '有効なメールアドレスを入力してください。' });
      return;
    }
    if (!isPasswordLongEnough(password)) {
      setError({ field: 'password', message: 'パスワードは8文字以上で入力してください。' });
      return;
    }

    try {
      await apiClient.register(address, null, password);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      // 送った時刻を渡し、メール確認画面で再送の待ち時間（60 秒）を数える
      router.replace({ pathname: '/sign-up-auth', params: { email: address, sentAt: String(Date.now()) } });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message.toLowerCase() : '';
      if (/already exists|already registered|already in use|user_already_exists/.test(message)) {
        setError({ field: 'email', message: 'このメールアドレスは登録済みなのでログインしてください。' });
      } else if (/invalid email/.test(message)) {
        setError({ field: 'email', message: '有効なメールアドレスを入力してください。' });
      } else if (/password too long/.test(message)) {
        setError({ field: 'password', message: 'パスワードは128文字以内で入力してください。' });
      } else {
        setError({ field: 'form', message: authError(cause, '登録できませんでした。時間をおいて再試行してください。') });
      }
    }
  });

  return (
    <AuthCardLayout
      title="新規登録"
      step={0}
      onBack={() => router.canGoBack() ? router.back() : router.replace('/')}
      footer={
        <>
          <AppText variant="caption" tone="muted" style={styles.terms}>
            利用規約とプライバシーポリシーに同意して登録
          </AppText>
          <PrimaryButton label="登録する" onPress={handleSubmit} loading={loading} />
          <TextButton
            label="ログインはこちら"
            disabled={loading}
            onPress={() => router.navigate({ pathname: '/sign-in', params: email.trim() ? { email: email.trim() } : {} })}
          />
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
          autoComplete="email"
          textContentType="emailAddress"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setError(undefined);
          }}
          editable={!loading}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={error?.field === 'email' ? error.message : undefined}
        />
        <AuthField
          label="パスワード"
          placeholder="8文字以上"
          password
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          textContentType="newPassword"
          inputRef={passwordRef}
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setError(undefined);
          }}
          editable={!loading}
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
          error={error?.field === 'password' ? error.message : undefined}
        />
        {error?.field === 'form' && <AuthError message={error.message} />}
      </AuthFields>
    </AuthCardLayout>
  );
}

const styles = StyleSheet.create({
  // 同意の一文は主ボタンの上に 16 空けて置く（下の操作の間隔 8 に足す）
  terms: { textAlign: 'center', marginBottom: spacing.xs },
});
