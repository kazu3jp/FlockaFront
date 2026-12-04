import { GlassTextField, PrimaryButton } from '@/components/glass';
import { AuthCardLayout, AuthFields } from '@/components/layout/AuthCardLayout';
import { Alert } from 'react-native';
import { showInputError } from '@/utils/alert';
import { apiClient } from '@/utils/api';
import { isPasswordLongEnough } from '@/utils/validation';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

export default function ResetPassword() {
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const initialToken = typeof params.token === 'string' ? params.token : '';
  // メールのリンクから開いたときはコードが入っているので、入力欄を出さない
  const hasLinkToken = initialToken.length > 0;

  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    if (!token.trim()) {
      showInputError('メールに届いたコードを入力してください。');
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
      Alert.alert('失敗', 'パスワードのリセットに失敗しました。メールのリンクの有効期限が切れていないか確認してください。');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCardLayout
      title="新しいパスワード"
      subtitle="8文字以上で設定してください"
      onBack={() => router.replace('/sign-in')}
      footer={<PrimaryButton label="更新する" onPress={handleReset} loading={loading} />}
    >
      <AuthFields>
        {!hasLinkToken && (
          <GlassTextField
            label="メールに届いたコード"
            value={token}
            onChangeText={setToken}
            autoCapitalize="none"
            autoCorrect={false}
          />
        )}
        <GlassTextField
          label="パスワード"
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          password
        />
        <GlassTextField
          label="もう一度入力"
          value={confirm}
          onChangeText={setConfirm}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          password
        />
      </AuthFields>
    </AuthCardLayout>
  );
}
