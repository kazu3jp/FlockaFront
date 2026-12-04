import { AuthField, authError, useAuthSubmission } from '@/components/auth/AuthForm';
import { rememberResetEmail } from '@/components/auth/resetEmail';
import { PrimaryButton } from '@/components/glass';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { apiClient } from '@/utils/api';
import { isValidEmail } from '@/utils/validation';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

export default function ForgotPassword() {
  const { email: initialEmail } = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(initialEmail ?? '');
  const [error, setError] = useState<string>();
  const { loading, submit } = useAuthSubmission();

  const goToSignIn = () => router.dismissTo({ pathname: '/sign-in', params: { email: email.trim() } });
  const handleRequest = () => submit(async () => {
    const address = email.trim();
    setError(undefined);
    if (!isValidEmail(address)) {
      setError('有効なメールアドレスを入力してください。');
      return;
    }

    try {
      await apiClient.forgotPassword(address);
      await rememberResetEmail(address).catch(() => {});
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      goToSignIn();
      Alert.alert('送信受付', '登録済みの場合は再設定メールが届くので、メールボックスを確認してください。');
    } catch (cause) {
      setError(authError(cause, '再設定メールを送信できませんでした。時間をおいて再試行してください。'));
    }
  });

  return (
    <AuthCardLayout
      title="パスワードをリセットする"
      subtitle="登録済みのメールアドレスにリセット用のメールを送信します。"
      onBack={() => router.canGoBack() ? router.back() : goToSignIn()}
      footer={<PrimaryButton label="リセットメールを送信する" onPress={handleRequest} loading={loading} />}
    >
      <AuthField
        label="メールアドレス"
        placeholder="sample@example.com"
        value={email}
        onChangeText={(value) => { setEmail(value); setError(undefined); }}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        keyboardType="email-address"
        editable={!loading}
        returnKeyType="send"
        onSubmitEditing={handleRequest}
        error={error}
      />
    </AuthCardLayout>
  );
}
