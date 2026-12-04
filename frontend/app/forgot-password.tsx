import { GlassTextField, PrimaryButton } from '@/components/glass';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { Alert } from 'react-native';
import { showInputError } from '@/utils/alert';
import { apiClient } from '@/utils/api';
import { isValidEmail } from '@/utils/validation';
import { router } from 'expo-router';
import { useState } from 'react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async () => {
    const trimmed = email.trim();
    if (!trimmed || !isValidEmail(trimmed)) {
      showInputError('有効なメールアドレスを入力してください。');
      return;
    }

    try {
      setLoading(true);
      await apiClient.forgotPassword(trimmed);
      Alert.alert('送信完了', 'パスワードリセット用のメールを送信しました。メールを確認してください。', [
        { text: 'ログインへ', onPress: () => router.replace('/sign-in') }
      ]);
    } catch (error) {
      console.error('Forgot password failed:', error);
      Alert.alert('送信失敗', 'パスワードリセットの送信に失敗しました。時間をおいて再度お試しください。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardLayout
      title="パスワード再設定"
      subtitle="登録したメールに再設定のリンクを送ります"
      onBack={() => router.replace('/sign-in')}
      footer={<PrimaryButton label="メールを送る" onPress={handleRequest} loading={loading} />}
    >
      <GlassTextField
        label="メールアドレス"
        placeholder="name@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
      />
    </AuthCardLayout>
  );
}
