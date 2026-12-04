import { GlassTextField, PrimaryButton, TextButton } from '@/components/glass';
import { AuthCardLayout, AuthFields } from '@/components/layout/AuthCardLayout';
import { spacing } from '@/constants/theme';
import { Alert, StyleSheet, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { handleCommonNetworkError, showInputError, showUnexpectedErrorAlert } from '@/utils/alert';
import { errorMessageIncludes } from '@/utils/errors';
import { getCredentialsInputError } from '@/utils/validation';
import { router } from 'expo-router';
import { useState } from "react";

export default function SignIn() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const { login } = useAuth();

  /** ログイン失敗時のアラート（上から順に判定する） */
  const showSignInError = (error: unknown) => {
    if (!(error instanceof Error)) {
      showUnexpectedErrorAlert();
      return;
    }

    if (errorMessageIncludes(error, 'Please verify your email')) {
      // メール認証が必要な場合は専用ページに遷移
      Alert.alert(
        "メール認証が必要です",
        "ログインにはメールアドレスの認証が必要です。認証を完了してからログインしてください。",
        [
          {
            text: "認証画面へ",
            onPress: () => {
              router.replace({
                pathname: '/sign-up-auth',
                params: { email: email.trim() }
              });
            }
          },
          { text: "キャンセル", style: "cancel" }
        ]
      );
      return;
    }

    if (errorMessageIncludes(error, 'Invalid email or password')) {
      Alert.alert(
        "ログイン失敗",
        "メールアドレスまたはパスワードが正しくありません。\n\n• パスワードが間違っている可能性があります\n• 大文字・小文字も正確に入力してください\n• アカウントが存在しない可能性があります",
        [
          {
            text: "パスワードを忘れた場合",
            style: "destructive",
            onPress: () => {
              Alert.alert(
                "パスワードリセット",
                "パスワードリセット機能は現在準備中です。サポートにお問い合わせください。",
                [{ text: "OK", style: "default" }]
              );
            }
          },
          { text: "再入力", style: "default" }
        ]
      );
      return;
    }

    if (errorMessageIncludes(error, 'Email and password are required')) {
      showInputError("メールアドレスとパスワードを入力してください。");
      return;
    }

    // 接続エラー・タイムアウト・サーバーエラー(500)
    if (handleCommonNetworkError(error, () => handleSignIn())) return;

    if (errorMessageIncludes(error, '403', 'Forbidden')) {
      Alert.alert(
        "アクセスエラー",
        "アカウントがロックされているか、アクセスが制限されています。",
        [{ text: "OK", style: "default" }]
      );
      return;
    }

    // その他のエラー
    Alert.alert(
      "ログインエラー",
      "ログインできませんでした。しばらく時間をおいてから再度お試しください。",
      [{ text: "OK", style: "default" }]
    );
  };

  const handleSignIn = async () => {
    const inputError = getCredentialsInputError(email, password, {
      bothEmptyMessage: "メールアドレスとパスワードを入力してください。",
    });
    if (inputError) {
      showInputError(inputError);
      return;
    }

    setIsLoading(true);
    try {
      const user = await login(email.trim(), password);
      router.replace(user.email_verified ? '/(tabs)/home' : '/sign-up-auth');
    } catch (error) {
      console.error('Login error:', error);
      showSignInError(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthCardLayout
      title="ログイン"
      onBack={() => router.canGoBack() ? router.back() : router.replace('/')}
      footer={
        <>
          <PrimaryButton label="ログイン" onPress={handleSignIn} loading={isLoading} />
          <TextButton label="新規登録はこちら" onPress={() => router.navigate('/sign-up')} />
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
        <View>
          <GlassTextField
            label="パスワード"
            password
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            value={password}
            onChangeText={setPassword}
          />
          <TextButton
            label="パスワードを忘れた"
            tone="muted"
            style={styles.forgot}
            onPress={() => router.push({ pathname: '/forgot-password' })}
          />
        </View>
      </AuthFields>
    </AuthCardLayout>
  );
}

const styles = StyleSheet.create({
  // 入力欄の右端に文字をそろえる（文字ボタンの左右の余白 8 を打ち消す）
  forgot: { alignSelf: 'flex-end', marginRight: -spacing.xs },
});
