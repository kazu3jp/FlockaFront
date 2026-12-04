import { GlassSurface, MeishiCard } from '@/components/glass';
import { radii } from '@/constants/theme';
import { apiClient, type Card } from '@/utils/api';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View, useWindowDimensions, type FlatList } from 'react-native';
import { HOME_CARD_SPACING, homeCardWidth } from './cardSize';

/** 一覧の名刺。読み込み前は端末に残した名刺名だけの仮の 1 枚（画像なし）を出す */
export type CarouselCard = Pick<Card, 'id' | 'card_name' | 'image_key'> & Partial<Pick<Card, 'image_url'>>;

type MyCardCarouselProps = {
  cards: CarouselCard[];
  selectedId: string | null;
  onSelect: (cardId: string) => void;
  /** 中央にぴったり止まっている名刺。なぞっている途中は undefined（QR を名刺と一致させるため） */
  onCentered?: (cardId: string | undefined) => void;
  isLoading: boolean;
};

/** 名刺の影が切れないように、列の上下に空ける余白 */
export const CAROUSEL_PAD_TOP = 8;
export const CAROUSEL_PAD_BOTTOM = 40;

const goToEdit = (cardId: string) => router.push(`/edit-card?id=${cardId}`);

/**
 * 自分の名刺の横並び。今の名刺を中央に大きく置き、左右の名刺は画面の端に少しだけ覗かせる（薄いすりガラス）。
 * 左右になぞると名刺が変わる。長押しで編集。
 */
export const MyCardCarousel = memo(function MyCardCarousel({ cards, selectedId, onSelect, onCentered, isLoading }: MyCardCarouselProps) {
  const { width } = useWindowDimensions();
  const cardWidth = homeCardWidth(width);
  const itemWidth = cardWidth + HOME_CARD_SPACING;
  const sideMargin = Math.max(0, (width - cardWidth) / 2);
  const list = useRef<FlatList<CarouselCard>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const settledIndex = useRef(-1);
  const centered = useRef<string | undefined | null>(null);
  const selectedIndex = Math.max(0, cards.findIndex(({ id }) => id === selectedId));

  /** 中央の名刺が変わったときだけ知らせる */
  const reportCenter = useCallback((x: number) => {
    const index = Math.round(x / itemWidth);
    const id = Math.abs(x - index * itemWidth) < 2 ? cards[index]?.id : undefined;
    if (id === centered.current) return;
    centered.current = id;
    onCentered?.(id);
  }, [cards, itemWidth, onCentered]);

  // 並びが変わったとき（作成・削除の後）と、外から選択が変わったとき（作成直後の名刺・前回の名刺）に、選択中の名刺へ合わせる
  const cardKey = useMemo(() => cards.map(({ id }) => id).join(','), [cards]);
  useEffect(() => {
    if (!cards.length || isLoading) return;
    settledIndex.current = selectedIndex;
    list.current?.scrollToOffset({ offset: selectedIndex * itemWidth, animated: false });
    centered.current = null;
    reportCenter(selectedIndex * itemWidth);
    // reportCenter は cards が変わると作り直されるので、cardKey で十分
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardKey, itemWidth, selectedIndex, isLoading]);

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <MeishiCard width={cardWidth} accessibilityLabel="名刺を読み込み中" />
      </View>
    );
  }

  const settle = (x: number) => {
    reportCenter(x);
    const index = Math.round(x / itemWidth);
    // 止まった位置（名刺のちょうど中央）でだけ選択を変える。Web では慣性の終わりが来ないため onScroll で見る
    if (Math.abs(x - index * itemWidth) > 1 || index === settledIndex.current) return;
    const card = cards[index];
    if (!card) return;
    settledIndex.current = index;
    if (card.id !== selectedId) onSelect(card.id);
  };

  return (
    <Animated.FlatList
      ref={list}
      data={cards}
      horizontal
      nestedScrollEnabled
      keyExtractor={(card) => card.id}
      showsHorizontalScrollIndicator={false}
      style={{ width, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: sideMargin, paddingTop: CAROUSEL_PAD_TOP, paddingBottom: CAROUSEL_PAD_BOTTOM }}
      ItemSeparatorComponent={Separator}
      snapToInterval={itemWidth}
      decelerationRate="fast"
      disableIntervalMomentum
      scrollEventThrottle={16}
      initialScrollIndex={selectedIndex}
      getItemLayout={(_, index) => ({ length: itemWidth, offset: itemWidth * index, index })}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
        useNativeDriver: true,
        listener: ({ nativeEvent }: { nativeEvent: { contentOffset: { x: number } } }) => settle(nativeEvent.contentOffset.x),
      })}
      onMomentumScrollEnd={({ nativeEvent }) => settle(nativeEvent.contentOffset.x)}
      renderItem={({ item: card, index }) => {
        const inputRange = [(index - 1) * itemWidth, index * itemWidth, (index + 1) * itemWidth];
        const frost = scrollX.interpolate({ inputRange, outputRange: [1, 0, 1], extrapolate: 'clamp' });
        const scale = scrollX.interpolate({ inputRange, outputRange: [0.95, 1, 0.95], extrapolate: 'clamp' });
        const current = card.id === selectedId;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${card.card_name}の名刺`}
            accessibilityHint={current ? '長押しで編集' : 'この名刺で交換する'}
            accessibilityState={{ selected: current }}
            onPress={() => {
              if (!current) list.current?.scrollToOffset({ offset: index * itemWidth, animated: true });
            }}
            onLongPress={() => goToEdit(card.id)}>
            <Animated.View style={{ transform: [{ scale }] }}>
              <MeishiCard
                uri={apiClient.resolveCardImageUrl(card.image_url, card.image_key)}
                width={cardWidth}
                accessibilityLabel={`${card.card_name}の名刺`}
                priority={current ? 'high' : 'normal'}
              />
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: frost }]}>
                <GlassSurface radius={radii.card} intensity={12} style={StyleSheet.absoluteFill} />
              </Animated.View>
            </Animated.View>
          </Pressable>
        );
      }}
    />
  );
});

function Separator() {
  return <View style={{ width: HOME_CARD_SPACING }} />;
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', paddingTop: CAROUSEL_PAD_TOP, paddingBottom: CAROUSEL_PAD_BOTTOM },
});
