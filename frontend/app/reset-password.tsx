import { GlassTextField, PrimaryButton } from '@/components/glass';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { Alert } from 'react-native';
import { showInputError } from '@/utils/alert';
import { apiClient } from '@/utils/api';
import { isPasswordLongEnough } from '@/utils/validation';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

export default function ResetPassword() {
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const initialToken = typeof params.token === 'string' ? params.token : '';

  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!token.trim()) {
      showInputError('メールに記載されたトークンを入力してください。');
      return;
    }
    if (!isPasswordLongEnough(password)) {
      showInputError('パスワードは8文字以上で設定してください。');
      return;
    }
    if (password !== confirm) {
      showInputError('パスワードが一致しません。');
      return;
    }

    try {
      setLoading(true);
      await apiClient.resetPassword(token.trim(), password);
      Alert.alert('完了', 'パスワードを更新しました。ログインしてください。', [
        { text: 'ログインへ', onPress: () => router.replace('/sign-in') }
      ]);
    } catch (error) {
      console.error('Reset password failed:', error);
      Alert.alert('失敗', 'パスワードのリセットに失敗しました。トークンの有効期限を確認してください。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardLayout
      title="パスワードを再設定する"
      subtitle="メールに記載されたトークンと新しいパスワードを入力してください。"
      onBack={() => router.replace('/sign-in')}
      footer={<PrimaryButton label="パスワードを更新する" onPress={handleReset} loading={loading} />}
    >
      <GlassTextField
        label="メールのトークン"
        value={token}
        onChangeText={setToken}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <GlassTextField
        label="新しいパスワード"
        placeholder="8文字以上"
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        password
      />
      <GlassTextField
        label="新しいパスワード（確認）"
        value={confirm}
        onChangeText={setConfirm}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        password
      />
    </AuthCardLayout>
  );
}
