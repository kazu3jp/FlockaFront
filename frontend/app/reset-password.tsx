import { AuthField, authError, useAuthSubmission } from '@/components/auth/AuthForm';
import { usePendingResetEmail } from '@/components/auth/resetEmail';
import { PrimaryButton } from '@/components/glass';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { apiClient } from '@/utils/api';
import { isPasswordLongEnough } from '@/utils/validation';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, type TextInput } from 'react-native';

export default function ResetPassword() {
  const params = useLocalSearchParams<{ token?: string; email?: string }>();
  const pendingEmail = usePendingResetEmail();
  const [token, setToken] = useState(params.token ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<{ field: 'token' | 'password' | 'confirm'; message: string }>();
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const { loading, submit } = useAuthSubmission();

  const goToSignIn = () => router.replace({ pathname: '/sign-in', params: { email: params.email ?? pendingEmail } });
  const handleReset = () => submit(async () => {
    setError(undefined);
    if (!token.trim()) {
      setError({ field: 'token', message: 'メールに記載されたトークンを入力してください。' });
      return;
    }
    if (!isPasswordLongEnough(password) || password.length > 128) {
      setError({ field: 'password', message: 'パスワードは8文字以上128文字以内で入力してください。' });
      return;
    }
    if (password !== confirm) {
      setError({ field: 'confirm', message: '新しいパスワードと同じ内容を入力してください。' });
      return;
    }

    try {
      await apiClient.resetPassword(token.trim(), password);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      goToSignIn();
      Alert.alert('変更完了', '新しいパスワードでログインしてください。');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message.toLowerCase() : '';
      if (/invalid token|expired token|token expired/.test(message)) {
        setError({ field: 'token', message: 'トークンが無効なので再設定メールを取り直してください。' });
      } else {
        setError({ field: 'confirm', message: authError(cause, 'パスワードを変更できませんでした。時間をおいて再試行してください。') });
      }
    }
  });

  return (
    <AuthCardLayout
      title="パスワードを再設定する"
      subtitle="メールに記載されたトークンと新しいパスワードを入力してください。"
      onBack={goToSignIn}
      footer={<PrimaryButton label="パスワードを更新する" onPress={handleReset} loading={loading} />}
    >
      <AuthField
        label="メールのトークン"
        value={token}
        onChangeText={(value) => { setToken(value); setError(undefined); }}
        autoCapitalize="none"
        autoCorrect={false}
        editable={!loading}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        error={error?.field === 'token' ? error.message : undefined}
      />
      <AuthField
        label="新しいパスワード"
        placeholder="8文字以上"
        value={password}
        onChangeText={(value) => { setPassword(value); setError(undefined); }}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        password
        inputRef={passwordRef}
        editable={!loading}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmRef.current?.focus()}
        error={error?.field === 'password' ? error.message : undefined}
      />
      <AuthField
        label="新しいパスワード（確認）"
        value={confirm}
        onChangeText={(value) => { setConfirm(value); setError(undefined); }}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        password
        inputRef={confirmRef}
        editable={!loading}
        returnKeyType="go"
        onSubmitEditing={handleReset}
        error={error?.field === 'confirm' ? error.message : undefined}
      />
    </AuthCardLayout>
  );
}
