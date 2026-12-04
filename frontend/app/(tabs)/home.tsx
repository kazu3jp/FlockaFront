import { router, Stack } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassBackground, PrimaryButton, SegmentedSwitch } from '@/components/glass';
import { ExchangeScanner } from '@/components/exchange/ExchangeScanner';
import { CardQRCode } from '@/components/home/CardQRCode';
import { MyCardCarousel } from '@/components/home/MyCardCarousel';
import QRExchangeLogPreview from '@/components/QRExchangeLogPreview';
import { colors, fonts } from '@/constants/theme';
import { REFRESH_CONTROL_COLORS } from '@/constants/ui';
import { useCardQRCode } from '@/hooks/useCardQRCode';
import { useMyCards } from '@/hooks/useMyCards';
import { useQRExchangeNotifications } from '@/hooks/useQRExchangeNotifications';

const options = [
  { key: 'show', label: '見せる', icon: (color: string) => <MaterialIcons name="qr-code" size={18} color={color} /> },
  { key: 'scan', label: '読み取る', icon: (color: string) => <MaterialIcons name="qr-code-scanner" size={18} color={color} /> },
];

export default function Home() {
  const { cards, selectedId, isLoading, refreshing, onRefresh } = useMyCards();
  const [preferredCardId, setPreferredCardId] = useState<string | null>(null);
  const selectedCard = cards.find(({ id }) => id === preferredCardId)
    ?? cards.find(({ id }) => id === selectedId);
  const { qrValue, isGeneratingQR } = useCardQRCode(selectedCard?.id ?? null);
  const { newExchangeLog, showPreview, closePreview } = useQRExchangeNotifications();
  const [width, setWidth] = useState(0);
  const focused = useIsFocused();
  const pager = useRef<ScrollView>(null);
  const pageIndex = useRef(0);
  const [pagePosition, setPagePosition] = useState(0);
  const page = pagePosition >= 0.5 ? 'scan' : 'show';
  const openPage = (key: string) => pager.current?.scrollTo({ x: key === 'scan' ? width : 0, animated: true });
  const changeCard = () => openPage('show');
  const cameraVisible = focused && !showPreview && Math.abs(1 - pagePosition) < 0.002;

  useEffect(() => {
    pager.current?.scrollTo({ x: width * pageIndex.current, animated: false });
  }, [width]);

  return (
    <GlassBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <View style={{ width: 250, alignSelf: 'center', marginTop: 12, marginBottom: 24 }}>
          <SegmentedSwitch options={options} value={page} onChange={openPage} />
        </View>
        <ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          nestedScrollEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={({ nativeEvent }) => {
            if (nativeEvent.layoutMeasurement.width > 0) {
              const position = nativeEvent.contentOffset.x / nativeEvent.layoutMeasurement.width;
              pageIndex.current = position >= 0.5 ? 1 : 0;
              setPagePosition(position);
            }
          }}
          onLayout={({ nativeEvent }) => {
            setWidth(nativeEvent.layout.width);
          }}
        >
          <ScrollView
            style={{ width }}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            accessibilityElementsHidden={page !== 'show'}
            importantForAccessibility={page === 'show' ? 'auto' : 'no-hide-descendants'}
            contentContainerStyle={{ paddingBottom: 16, gap: 24, alignItems: 'center' }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} {...REFRESH_CONTROL_COLORS} />}
          >
            <View style={{ width: '100%' }}>
              <MyCardCarousel cards={cards} selectedId={selectedCard?.id ?? null} onSelect={setPreferredCardId} isLoading={isLoading} />
            </View>
            {selectedCard && <CardQRCode value={qrValue} isGenerating={isGeneratingQR} cardName={selectedCard.card_name} />}
          </ScrollView>

          <ScrollView
            style={{ width }}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            accessibilityElementsHidden={page !== 'scan'}
            importantForAccessibility={page === 'scan' ? 'auto' : 'no-hide-descendants'}
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16 }}
          >
            {selectedCard ? (
              cameraVisible
                ? <ExchangeScanner cardId={selectedCard.id} cardName={selectedCard.card_name} onSelectCard={changeCard} />
                : <View style={{ aspectRatio: 0.74, maxHeight: 480, borderRadius: 28, backgroundColor: '#252529' }} />
            ) : isLoading ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <View style={{ gap: 16, marginTop: 24 }}>
                <Text style={{ color: colors.text, fontFamily: fonts.bold, textAlign: 'center' }}>交換する名刺を作成してください</Text>
                <PrimaryButton label="名刺を作成する" onPress={() => router.navigate('/create-card')} />
              </View>
            )}
          </ScrollView>
        </ScrollView>
        <QRExchangeLogPreview visible={showPreview} onClose={closePreview} exchangeLog={newExchangeLog} />
      </SafeAreaView>
    </GlassBackground>
  );
}
