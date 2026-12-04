import { AppText, GlassTextField, PrimaryButton, TextButton } from '@/components/glass';
import { AuthCardLayout, AuthFields } from '@/components/layout/AuthCardLayout';
import { spacing } from '@/constants/theme';
import { Alert, StyleSheet } from 'react-native';
import { handleCommonNetworkError, showInputError, showUnexpectedErrorAlert } from '@/utils/alert';
import { apiClient } from '@/utils/api';
import { errorMessageIncludes } from '@/utils/errors';
import { getCredentialsInputError } from '@/utils/validation';
import { router } from 'expo-router';
import { useState } from "react";

export default function SignUp() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  /** 登録失敗時のアラート（上から順に判定する） */
  const showSignUpError = (error: unknown) => {
    if (!(error instanceof Error)) {
      showUnexpectedErrorAlert();
      return;
    }

    if (errorMessageIncludes(error, 'Email already exists', 'already registered')) {
      Alert.alert(
        "登録エラー",
        "このメールアドレスは既に登録されています。\n\n• 別のメールアドレスで登録してください\n• 既にアカウントをお持ちの場合はログイン画面をご利用ください",
        [
          { text: "ログイン画面へ", onPress: () => router.navigate('/sign-in') },
          { text: "再入力", style: "cancel" }
        ]
      );
      return;
    }

    if (errorMessageIncludes(error, 'Invalid email format')) {
      showInputError("正しいメールアドレスの形式で入力してください。");
      return;
    }

    if (errorMessageIncludes(error, 'Password must be at least')) {
      showInputError("パスワードは8文字以上で入力してください。");
      return;
    }

    if (errorMessageIncludes(error, 'Name is required')) {
      showInputError("名前を入力してください。");
      return;
    }

    // 接続エラー・タイムアウト・サーバーエラー(500)
    if (handleCommonNetworkError(error, () => handleSignUp())) return;

    // その他のエラー
    Alert.alert(
      "登録エラー",
      "アカウントの登録に失敗しました。しばらく時間をおいてから再度お試しください。",
      [{ text: "OK", style: "default" }]
    );
  };

  const handleSignUp = async () => {
    const inputError = getCredentialsInputError(email, password, {
      bothEmptyMessage: "すべての項目を入力してください。",
      checkPasswordLength: true,
    });
    if (inputError) {
      showInputError(inputError);
      return;
    }

    setIsLoading(true);
    try {
      await apiClient.register(email.trim(), null, password);

      // 登録成功時はメール認証画面へ
      router.replace({
        pathname: '/sign-up-auth',
        params: { email: email.trim() }
      });
    } catch (error) {
      console.error('Registration error:', error);
      showSignUpError(error);
    } finally {
      setIsLoading(false);
    }
  };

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
          <PrimaryButton label="登録する" onPress={handleSignUp} loading={isLoading} />
          <TextButton label="ログインはこちら" onPress={() => router.navigate('/sign-in')} />
        </>
      }
    >
      <AuthFields>
        <GlassTextField
          label="メールアドレス"
          placeholder="name@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
        />
        <GlassTextField
          label="パスワード"
          placeholder="8文字以上"
          password
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          value={password}
          onChangeText={setPassword}
        />
      </AuthFields>
    </AuthCardLayout>
  );
}

const styles = StyleSheet.create({
  // 同意の一文は主ボタンの上に 16 空けて置く（下の操作の間隔 8 に足す）
  terms: { textAlign: 'center', marginBottom: spacing.xs },
});
