import { AuthField, authError, useAuthSubmission } from '@/components/auth/AuthForm';
import { usePendingResetEmail } from '@/components/auth/resetEmail';
import { PrimaryButton } from '@/components/glass';
import { AuthCardLayout, AuthFields } from '@/components/layout/AuthCardLayout';
import { apiClient } from '@/utils/api';
import { isPasswordLongEnough } from '@/utils/validation';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, type TextInput } from 'react-native';

export default function ResetPassword() {
  const params = useLocalSearchParams<{ token?: string | string[]; email?: string }>();
  const initialToken = typeof params.token === 'string' ? params.token : '';
  // メールのリンクから開いたときはコードが入っているので、入力欄を出さない
  const hasLinkToken = initialToken.length > 0;
  // 再設定を頼んだ端末なら、終わった後のログインにアドレスを補う
  const pendingEmail = usePendingResetEmail();
  const [token, setToken] = useState(initialToken);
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
      setError({ field: 'token', message: 'メールに届いたコードを入力してください。' });
      return;
    }
    if (!isPasswordLongEnough(password) || password.length > 128) {
      setError({ field: 'password', message: 'パスワードは8文字以上128文字以内で入力してください。' });
      return;
    }
    if (password !== confirm) {
      setError({ field: 'confirm', message: '上と同じパスワードを入力してください。' });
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
        setError({
          field: hasLinkToken ? 'confirm' : 'token',
          message: 'リンクの有効期限が切れています。再設定メールを送り直してください。',
        });
      } else {
        setError({ field: 'confirm', message: authError(cause, 'パスワードを変更できませんでした。時間をおいて再試行してください。') });
      }
    }
  });

  return (
    <AuthCardLayout
      title="新しいパスワード"
      subtitle="8文字以上で設定してください"
      onBack={goToSignIn}
      footer={<PrimaryButton label="更新する" onPress={handleReset} loading={loading} />}
    >
      <AuthFields>
        {!hasLinkToken && (
          <AuthField
            label="メールに届いたコード"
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
        )}
        <AuthField
          label="パスワード"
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
          label="もう一度入力"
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
      </AuthFields>
    </AuthCardLayout>
  );
}
