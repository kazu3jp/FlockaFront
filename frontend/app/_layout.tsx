import {
  ZenKakuGothicNew_400Regular,
  ZenKakuGothicNew_500Medium,
  ZenKakuGothicNew_700Bold,
} from '@expo-google-fonts/zen-kaku-gothic-new';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, usePathname, useRootNavigationState } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Image, View } from 'react-native';
import 'react-native-reanimated';

import { APP_BACKGROUND_COLOR } from '@/constants/ui';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/useColorScheme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

function StartupSplash() {
  const { isLoading, isAuthenticated } = useAuth();
  const pathname = usePathname();
  const navigation = useRootNavigationState();

  useEffect(() => {
    if (!navigation?.key || isLoading || (isAuthenticated && pathname === '/')) return;

    const frame = requestAnimationFrame(() => void SplashScreen.hideAsync().catch(() => {}));
    return () => cancelAnimationFrame(frame);
  }, [isAuthenticated, isLoading, navigation?.key, pathname]);

  return null;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [loaded, fontError] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    ZenKakuGothicNew_400Regular,
    ZenKakuGothicNew_500Medium,
    ZenKakuGothicNew_700Bold,
  });

  if (!loaded && !fontError) return null;

  return (
    <View style={{ flex: 1, backgroundColor: APP_BACKGROUND_COLOR }}>
      <AuthProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <Stack
            screenOptions={{
              headerTitle: () => (
                <Image
                  source={require('../assets/images/flocka-font.png')}
                  style={{ width: 110, height: 30, resizeMode: 'contain', marginTop: 5, marginBottom: 10}}
                />
              ),
              headerTitleAlign: 'center',
              headerStyle: { backgroundColor: "#f8f8f8" },
              headerTintColor: "#333",
              headerTitleStyle: { fontWeight: "bold" },
            }}
            >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="sign-in" options={{ headerShown: false }} />
            <Stack.Screen name="sign-up" options={{ headerShown: false }} />
            <Stack.Screen name="sign-up-auth" options={{ headerShown: false }} />
            <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
            <Stack.Screen name="reset-password" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="+not-found" />
            </Stack>
          <StartupSplash />
          <StatusBar style="auto" />
        </ThemeProvider>
      </AuthProvider>
    </View>
  );
}
