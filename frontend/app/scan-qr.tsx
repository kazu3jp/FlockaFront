import { ExchangeScanner, ScannerFrame } from '@/components/exchange/ExchangeScanner';
import { AppText, GlassBackground, GlassIconButton, PrimaryButton, ScreenHeader } from '@/components/glass';
import { colors, SCREEN_GUTTER, spacing } from '@/constants/theme';
import { useMyCards } from '@/hooks/useMyCards';
import { apiClient } from '@/utils/api';
import { useIsFocused } from '@react-navigation/native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const close = () => router.canGoBack() ? router.back() : router.replace('/(tabs)/home');

export default function ScanQr() {
  const { selectedCardId } = useLocalSearchParams<{ selectedCardId?: string }>();
  const { cards, selectedId, isLoading } = useMyCards();
  const card = cards.find(({ id }) => id === (selectedCardId ?? selectedId));
  const focused = useIsFocused();

  return (
    <GlassBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.root}>
        <ScreenHeader title="読み取る" align="left" right={<GlassIconButton accessibilityLabel="閉じる" name="close" onPress={close} />} style={styles.header} />
        <View style={styles.body}>
          {card ? (
            focused
              ? <ExchangeScanner cardId={card.id} cardName={card.card_name} cardImageUri={apiClient.resolveCardImageUrl(card.image_url, card.image_key)} />
              : <ScannerFrame />
          ) : isLoading ? (
            <ScannerFrame style={styles.center}><ActivityIndicator color={colors.white} /></ScannerFrame>
          ) : (
            <>
              <ScannerFrame style={styles.center}>
                <AppText variant="body" tone="inverse" style={styles.message}>
                  {cards.length ? '交換する名刺を選んでください' : '名刺をつくると読み取れます'}
                </AppText>
              </ScannerFrame>
              <PrimaryButton
                label={cards.length ? '交換の画面へ' : '名刺をつくる'}
                onPress={() => router.navigate(cards.length ? '/(tabs)/home' : '/create-card')}
              />
            </>
          )}
        </View>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { marginTop: spacing.xs },
  body: { flex: 1, paddingHorizontal: SCREEN_GUTTER, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.md },
  center: { alignItems: 'center', justifyContent: 'center' },
  message: { textAlign: 'center', paddingHorizontal: spacing.md },
});
