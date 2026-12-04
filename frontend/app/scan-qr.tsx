import { ExchangeScanner } from '@/components/exchange/ExchangeScanner';
import { GlassBackground, GlassIconButton, PrimaryButton } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { useMyCards } from '@/hooks/useMyCards';
import { MaterialIcons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ScanQr() {
  const { selectedCardId } = useLocalSearchParams<{ selectedCardId?: string }>();
  const { cards, selectedId, isLoading } = useMyCards();
  const card = cards.find(({ id }) => id === (selectedCardId ?? selectedId));
  const focused = useIsFocused();

  return (
    <GlassBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text accessibilityRole="header" style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 22 }}>読み取る</Text>
            <GlassIconButton
              accessibilityLabel="閉じる"
              icon={<MaterialIcons name="close" color={colors.text} size={22} />}
              onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/home')}
            />
          </View>
          {card ? (
            focused && <ExchangeScanner cardId={card.id} cardName={card.card_name} />
          ) : isLoading ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <>
              <Text style={{ color: colors.text, fontFamily: fonts.bold, textAlign: 'center' }}>
                {cards.length ? '交換する名刺を選択してください' : '交換する名刺を作成してください'}
              </Text>
              <PrimaryButton
                label={cards.length ? '交換画面へ' : '名刺を作成する'}
                onPress={() => router.navigate(cards.length ? '/(tabs)/home' : '/create-card')}
              />
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </GlassBackground>
  );
}
