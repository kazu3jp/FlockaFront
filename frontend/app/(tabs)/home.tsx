import Animated, { runOnJS, useAnimatedScrollHandler, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useAuth } from '@/contexts/AuthContext';
import { useExchangeCardPreference } from '@/hooks/useExchangeCardPreference';
import { useExchangeDisplay } from '@/hooks/useExchangeDisplay';
import { useExchangeForeground } from '@/hooks/useExchangeForeground';
import { router, useLocalSearchParams } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const { createdCardId } = useLocalSearchParams<{ createdCardId?: string }>();
  const handledCardId = useRef<string | null>(null);
  const pendingCardId = createdCardId !== handledCardId.current ? createdCardId : undefined;
  const { cards, selectedId, loadedCards, isLoading, refreshing, onRefresh } = useMyCards(createdCardId);
  const { user } = useAuth();
  const { preferredCardId, ready, select } = useExchangeCardPreference(user?.id);
  const createdCard = pendingCardId ? cards.find(({ id }) => id === pendingCardId) : undefined;
  const selectedCard = ready ? createdCard ?? cards.find(({ id }) => id === preferredCardId)
    ?? cards.find(({ id }) => id === selectedId) : undefined;
  const activeCardId = selectedCard?.id ?? (!loadedCards ? preferredCardId : null);
  const [centeredCardId, setCenteredCardId] = useState<string | null>();
  const [width, setWidth] = useState(0);
  const focused = useIsFocused();
  const foreground = useExchangeForeground();
  const reduceMotion = useReducedMotion();
  const pager = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const pageIndex = useRef(0);
  const [position, setPosition] = useState(0);
  const pageWidth = useSharedValue(0);
  const lastPosition = useSharedValue(0);
  const page = position >= 2 ? 'scan' : 'show';
  const openPage = (key: string) => pager.current?.scrollTo({ x: key === 'scan' ? width : 0, animated: !reduceMotion });
  const changeCard = () => openPage('show');
  const updatePage = useCallback((next: number) => {
    pageIndex.current = next >= 2 ? 1 : 0;
    setPosition(next);
  }, []);
  const onScroll = useAnimatedScrollHandler(({ contentOffset }) => {
    if (!pageWidth.value) return;
    const progress = contentOffset.x / pageWidth.value;
    const next = progress <= 0.002 ? 0 : progress < 0.5 ? 1 : progress < 0.998 ? 2 : 3;
    if (lastPosition.value !== next) {
      lastPosition.value = next;
      runOnJS(updatePage)(next);
    }
  });

  const showQR = foreground && focused && position === 0;
  const { qrValue, cachedCardName, isGeneratingQR, retry } = useCardQRCode(user?.id, activeCardId, showQR, !!selectedCard);
  const cachedCard = useMemo(() => !loadedCards && activeCardId && cachedCardName
    ? { id: activeCardId, card_name: cachedCardName, image_key: '' }
    : undefined, [activeCardId, cachedCardName, loadedCards]);
  const centeredOnActiveCard = !!activeCardId && centeredCardId === activeCardId;
  const displayQR = showQR && centeredOnActiveCard && !!qrValue;
  const { newExchangeLog, showPreview, closePreview } = useQRExchangeNotifications(displayQR);
  useExchangeDisplay(displayQR && !showPreview);
  const cameraVisible = foreground && focused && !showPreview && position === 3;

  useEffect(() => {
    if (ready && selectedCard && selectedCard.id !== preferredCardId) select(selectedCard.id);
  }, [preferredCardId, ready, select, selectedCard]);

  useEffect(() => {
    if (!createdCard || !ready || !focused || !width) return;
    handledCardId.current = createdCard.id;
    pager.current?.scrollTo({ x: 0, animated: false });
    updatePage(0);
    router.setParams({ createdCardId: undefined });
  }, [createdCard, focused, ready, updatePage, width]);

  useEffect(() => {
    pager.current?.scrollTo({ x: width * pageIndex.current, animated: false });
  }, [width]);

  return (
    <GlassBackground>
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        <View style={{ width: 250, alignSelf: 'center', marginTop: 12, marginBottom: 24 }}>
          <SegmentedSwitch options={options} value={page} onChange={openPage} />
        </View>
        <Animated.ScrollView
          ref={pager}
          horizontal
          pagingEnabled
          nestedScrollEnabled
          directionalLockEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onLayout={({ nativeEvent }) => {
            pageWidth.value = nativeEvent.layout.width;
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
              <MyCardCarousel cards={cards} cachedCard={cachedCard} selectedId={activeCardId} onSelect={select} onCentered={setCenteredCardId} isLoading={!ready || (isLoading && !cards.length && !cachedCard)} />
            </View>
            {centeredOnActiveCard && (selectedCard || qrValue) && (
              <CardQRCode value={qrValue} isGenerating={isGeneratingQR} cardName={selectedCard?.card_name ?? cachedCardName ?? ''} onRetry={retry} />
            )}
            {centeredCardId === null && (
              <Text style={{ color: colors.text, fontFamily: fonts.bold, textAlign: 'center' }}>名刺を作成すると、交換用QRを表示できます</Text>
            )}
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
        </Animated.ScrollView>
        <QRExchangeLogPreview visible={showPreview} onClose={closePreview} exchangeLog={newExchangeLog} />
      </SafeAreaView>
    </GlassBackground>
  );
}
