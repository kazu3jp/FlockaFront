import { useIsFocused } from '@react-navigation/native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, GlassBackground, Icon, MeishiCard, PrimaryButton, SegmentedSwitch } from '@/components/glass';
import { ExchangeScanner, ScannerFrame } from '@/components/exchange/ExchangeScanner';
import { CardQRCode } from '@/components/home/CardQRCode';
import { CardStatusRow } from '@/components/home/CardStatusRow';
import { homeCardWidth } from '@/components/home/cardSize';
import { CAROUSEL_PAD_BOTTOM, MyCardCarousel, type CarouselCard } from '@/components/home/MyCardCarousel';
import QRExchangeLogPreview from '@/components/QRExchangeLogPreview';
import { SCREEN_GUTTER, spacing, TAB_BAR_SPACE } from '@/constants/theme';
import { REFRESH_CONTROL_COLORS } from '@/constants/ui';
import { useAuth } from '@/contexts/AuthContext';
import { useCardQRCode } from '@/hooks/useCardQRCode';
import { useExchangeCardPreference } from '@/hooks/useExchangeCardPreference';
import { useExchangeDisplay } from '@/hooks/useExchangeDisplay';
import { useExchangeForeground } from '@/hooks/useExchangeForeground';
import { useMyCards } from '@/hooks/useMyCards';
import { useQRExchangeNotifications } from '@/hooks/useQRExchangeNotifications';
import { apiClient } from '@/utils/api';

const options = [
  { key: 'show', label: '見せる', icon: (color: string) => <Icon name="qr" size={18} color={color} strokeWidth={1.7} /> },
  { key: 'scan', label: '読み取る', icon: (color: string) => <Icon name="scan" size={18} color={color} strokeWidth={1.7} /> },
];

/** 名刺の下の行と、QR の面との間隔 */
const ROW_GAP = spacing.sm;
const QR_GAP = spacing.md;

export default function Home() {
  // 作成直後の名刺（作成の確認画面から渡る）。その名刺を選び、「見せる」を開く
  const { createdCardId } = useLocalSearchParams<{ createdCardId?: string }>();
  const handledCardId = useRef<string | null>(null);
  const pendingCardId = createdCardId !== handledCardId.current ? createdCardId : undefined;
  const { cards, selectedId, loadedCards, isLoading, refreshing, onRefresh } = useMyCards(createdCardId);
  const { user } = useAuth();
  // 前回交換に使った名刺（アカウントごとに端末に残す）
  const { preferredCardId, ready, select } = useExchangeCardPreference(user?.id);
  const createdCard = pendingCardId ? cards.find(({ id }) => id === pendingCardId) : undefined;
  const selectedCard = ready
    ? createdCard ?? cards.find(({ id }) => id === preferredCardId) ?? cards.find(({ id }) => id === selectedId)
    : undefined;
  // 名刺一覧がまだ無い（オフラインの起動など）ときは、前回の名刺で端末に残した QR を出す
  const activeCardId = selectedCard?.id ?? (!loadedCards ? preferredCardId : null);
  const selectedImage = selectedCard ? apiClient.resolveCardImageUrl(selectedCard.image_url, selectedCard.image_key) : undefined;

  const [centeredCardId, setCenteredCardId] = useState<string | undefined>();
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const { width: screenWidth } = useWindowDimensions();
  const focused = useIsFocused();
  const foreground = useExchangeForeground();
  const pager = useRef<ScrollView>(null);
  const pageIndex = useRef(0);
  const [pagePosition, setPagePosition] = useState(0);
  const page = pagePosition >= 0.5 ? 'scan' : 'show';
  const openPage = (key: string) => pager.current?.scrollTo({ x: key === 'scan' ? width : 0, animated: true });
  const changeCard = () => openPage('show');

  // QR は「見せる」を正面で開いている間だけ用意する（裏に回ったら更新も通知の確認も止める）
  const showQR = foreground && focused && pagePosition < 0.002;
  const { qrValue, cachedCardName, isGeneratingQR, retry } = useCardQRCode(user?.id, activeCardId, showQR, !!selectedCard);
  const cachedCards = useMemo<CarouselCard[] | undefined>(() => !loadedCards && activeCardId && cachedCardName
    ? [{ id: activeCardId, card_name: cachedCardName, image_key: '' }]
    : undefined, [activeCardId, cachedCardName, loadedCards]);
  const shownCards: CarouselCard[] = cachedCards ?? cards;
  const shownName = selectedCard?.card_name ?? cachedCardName ?? '';
  // なぞっている途中や別の名刺が中央にある間は、QR を出さない（名刺と QR を必ず一致させる）
  const centeredOnActiveCard = !!activeCardId && centeredCardId === activeCardId;
  const displayQR = showQR && centeredOnActiveCard && !!qrValue;
  const { newExchangeLog, showPreview, closePreview } = useQRExchangeNotifications(displayQR);
  // QR を出している間は画面を明るくし、消灯させない
  useExchangeDisplay(displayQR && !showPreview);
  const cameraVisible = foreground && focused && !showPreview && Math.abs(1 - pagePosition) < 0.002;
  const noCards = loadedCards && !isLoading && cards.length === 0;
  // 名刺の形とボタンの幅を揃える
  const emptyWidth = homeCardWidth(screenWidth);
  const shownIndex = Math.max(0, shownCards.findIndex(({ id }) => id === activeCardId));

  useEffect(() => {
    if (ready && selectedCard && selectedCard.id !== preferredCardId) select(selectedCard.id);
  }, [preferredCardId, ready, select, selectedCard]);

  useEffect(() => {
    if (!createdCard || !ready || !focused || !width) return;
    handledCardId.current = createdCard.id;
    pageIndex.current = 0;
    pager.current?.scrollTo({ x: 0, animated: false });
    setPagePosition(0);
    router.setParams({ createdCardId: undefined });
  }, [createdCard, focused, ready, width]);

  useEffect(() => {
    pager.current?.scrollTo({ x: width * pageIndex.current, animated: false });
  }, [width]);

  return (
    <GlassBackground>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.root}>
        <View style={styles.switch}>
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
            setHeight(nativeEvent.layout.height);
          }}
        >
          <ScrollView
            style={{ width }}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            accessibilityElementsHidden={page !== 'show'}
            importantForAccessibility={page === 'show' ? 'auto' : 'no-hide-descendants'}
            contentContainerStyle={styles.showPage}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} {...REFRESH_CONTROL_COLORS} />}
          >
            {noCards ? (
              <View style={styles.empty}>
                <MeishiCard width={emptyWidth} accessibilityLabel="まだ名刺がありません" />
                <AppText variant="body" tone="secondary" style={styles.centerText}>交換する名刺がまだありません</AppText>
                <PrimaryButton label="名刺をつくる" onPress={() => router.navigate('/create-card')} style={{ width: emptyWidth }} />
              </View>
            ) : (
              <>
                <MyCardCarousel
                  cards={shownCards}
                  selectedId={activeCardId}
                  onSelect={select}
                  onCentered={setCenteredCardId}
                  isLoading={!ready || (isLoading && !cards.length && !cachedCards)}
                />
                {!!activeCardId && (!!selectedCard || !!qrValue) && (
                  <>
                    <View style={styles.statusRow}>
                      <CardStatusRow cardName={shownName} imageUri={selectedImage} count={shownCards.length} index={shownIndex} />
                    </View>
                    <View style={styles.qr}>
                      <CardQRCode
                        value={centeredOnActiveCard ? qrValue : ''}
                        isGenerating={!centeredOnActiveCard || isGeneratingQR}
                        onRetry={retry}
                      />
                    </View>
                  </>
                )}
              </>
            )}
          </ScrollView>

          <View
            style={[styles.scanPage, { width, height }]}
            accessibilityElementsHidden={page !== 'scan'}
            importantForAccessibility={page === 'scan' ? 'auto' : 'no-hide-descendants'}
          >
            {selectedCard && cameraVisible ? (
              <ExchangeScanner cardId={selectedCard.id} cardName={selectedCard.card_name} cardImageUri={selectedImage} onSelectCard={changeCard} />
            ) : (
              <ScannerFrame>
                {noCards && (
                  <View style={styles.scanEmpty}>
                    <AppText variant="body" tone="inverse" style={styles.centerText}>名刺をつくると読み取れます</AppText>
                  </View>
                )}
              </ScannerFrame>
            )}
          </View>
        </ScrollView>
        <QRExchangeLogPreview visible={showPreview} onClose={closePreview} exchangeLog={newExchangeLog} />
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // モック: 240×48。上は 16 空けて、名刺の列まで 24
  switch: { width: 240, alignSelf: 'center', marginTop: spacing.sm, marginBottom: spacing.md - 8 },
  // 名刺・チップ・QR を、スイッチとタブバーの間で上下の釣り合いがとれる位置に置く
  showPage: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: TAB_BAR_SPACE },
  // 名刺の列の下は影のために 40 空けているので、その分を戻して 16 にする
  statusRow: { marginTop: ROW_GAP - CAROUSEL_PAD_BOTTOM },
  qr: { marginTop: QR_GAP },
  scanPage: { paddingTop: 8, paddingHorizontal: SCREEN_GUTTER, paddingBottom: TAB_BAR_SPACE },
  empty: { alignItems: 'center', gap: spacing.md },
  centerText: { textAlign: 'center' },
  scanEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.md },
});
