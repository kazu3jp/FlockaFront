import { GlassBackground, PrimaryButton, SecondaryButton } from '@/components/glass';
import { AuthCardLayout } from '@/components/layout/AuthCardLayout';
import { AppLogo } from '@/components/layout/AppLogo';
import { LoadingView } from '@/components/layout/LoadingView';
import { useAuth } from '@/contexts/AuthContext';
import { useIsFocused } from '@react-navigation/native';
import { router } from 'expo-router';
import { useEffect } from 'react';
import "../global.css";

export default function HomeScreen() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const isFocused = useIsFocused();

  useEffect(() => {
    if (!isFocused || isLoading || !isAuthenticated || !user) return;

    // メール認証済みならホーム画面へ、未完了なら認証画面へ
    router.replace(user.email_verified ? '/(tabs)/home' : '/sign-up-auth');
  }, [isFocused, isAuthenticated, isLoading, user]);

  if (isLoading) {
    return (
      <GlassBackground>
        <LoadingView message="読み込み中..." />
      </GlassBackground>
    );
  }

  // 未認証の場合はスタート画面を表示
  return (
    <AuthCardLayout centered footer={
      <>
        <PrimaryButton label="はじめる" onPress={() => router.navigate('/sign-up')} />
        <SecondaryButton fullWidth label="ログイン" style={{ marginTop: 4 }} onPress={() => router.navigate('/sign-in')} />
      </>
    }>
      <AppLogo />
    </AuthCardLayout>
  );
}
