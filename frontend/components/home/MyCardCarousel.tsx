import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { FlatList, View, useWindowDimensions, type ListRenderItem, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import type { Card } from '@/utils/api';
import { AddCardButton } from './AddCardButton';
import { HOME_CARD_SPACING, HOME_CARD_WIDTH } from './cardSize';
import { MyCardItem } from './MyCardItem';

type CarouselCard = Pick<Card, 'id' | 'card_name' | 'image_key'>;
type CarouselItem = { type: 'add' } | { type: 'card'; card: CarouselCard; cached?: boolean };

type MyCardCarouselProps = {
  cards: Card[];
  cachedCard?: CarouselCard;
  selectedId: string | null;
  onSelect: (cardId: string) => void;
  // null は作成枠、undefined は枠の間または読み込み中。
  onCentered: (cardId: string | null | undefined) => void;
  isLoading: boolean;
};

const ITEM_WIDTH = HOME_CARD_WIDTH + HOME_CARD_SPACING;

const Separator = () => <View style={{ width: HOME_CARD_SPACING }} />;

/** 横スクロールの名刺一覧（先頭は「新しい名刺を作成」ボタン） */
export const MyCardCarousel = memo(function MyCardCarousel({ cards, cachedCard, selectedId, onSelect, onCentered, isLoading }: MyCardCarouselProps) {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<CarouselItem>>(null);
  const offset = useRef(0);
  const userScrolling = useRef(false);
  const items = useMemo<CarouselItem[]>(
    () => [{ type: 'add' }, ...(cachedCard
      ? [{ type: 'card' as const, card: cachedCard, cached: true }]
      : cards.map((card) => ({ type: 'card' as const, card })))],
    [cards, cachedCard]
  );

  const selectedIndex = items.findIndex((item) => item.type === 'card' && item.card.id === selectedId);

  const reportCenter = useCallback((fromScroll = false) => {
    const index = Math.round(offset.current / ITEM_WIDTH);
    const item = Math.abs(offset.current - index * ITEM_WIDTH) < 2 ? items[index] : undefined;
    const id = item?.type === 'card' ? item.card.id : item ? null : undefined;
    onCentered(isLoading ? undefined : id);
    if (fromScroll && userScrolling.current && id && id !== selectedId) onSelect(id);
  }, [isLoading, items, onCentered, onSelect, selectedId]);

  const scrollToSelected = useCallback(() => {
    if (isLoading || selectedIndex < 0 || Math.abs(offset.current - selectedIndex * ITEM_WIDTH) < 2) return;
    userScrolling.current = false;
    list.current?.scrollToOffset({ offset: selectedIndex * ITEM_WIDTH, animated: false });
  }, [isLoading, selectedIndex]);
  useEffect(scrollToSelected, [scrollToSelected]);
  useEffect(() => { reportCenter(); }, [reportCenter]);

  const handleScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = nativeEvent.contentOffset.x;
    reportCenter(true);
  };

  if (isLoading) return null;

  // 1枚のときは、スワイプで追加ボタンを開けるまま、隣の枠だけを隠す。
  const viewportWidth = items.length === 2 ? Math.min(width, ITEM_WIDTH) : width;
  // 左右の余白（名刺が画面中央に来るように）
  const sideMargin = Math.max(0, (viewportWidth - HOME_CARD_WIDTH) / 2);
  // 各名刺が中央に来る位置
  const snapOffsets = items.map((_, index) => index * ITEM_WIDTH);

  const renderItem: ListRenderItem<CarouselItem> = ({ item }) =>
    item.type === 'add' ? (
      <AddCardButton />
    ) : (
      <MyCardItem
        card={item.card}
        cached={item.cached}
        onPress={() => {
          userScrolling.current = false;
          onSelect(item.card.id);
          list.current?.scrollToOffset({ offset: items.indexOf(item) * ITEM_WIDTH, animated: false });
        }}
        isSelected={item.card.id === selectedId}
      />
    );

  return (
    <FlatList
      ref={list}
      className="max-h-72"
      style={{ width: viewportWidth, alignSelf: 'center' }}
      data={items}
      horizontal
      nestedScrollEnabled
      keyExtractor={(item) => (item.type === 'add' ? 'add' : item.card.id)}
      renderItem={renderItem}
      extraData={selectedId}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: sideMargin,
      }}
      ItemSeparatorComponent={Separator}
      snapToOffsets={snapOffsets}
      decelerationRate="fast"
      pagingEnabled={false}
      scrollEventThrottle={16}
      onScroll={handleScroll}
      onScrollBeginDrag={() => { userScrolling.current = true; }}
      onMomentumScrollEnd={(event) => {
        handleScroll(event);
        userScrolling.current = false;
      }}
      onContentSizeChange={scrollToSelected}
      initialScrollIndex={selectedIndex >= 0 ? selectedIndex : 0}
      getItemLayout={(_, index) => ({
        length: ITEM_WIDTH,
        offset: ITEM_WIDTH * index,
        index,
      })}
    />
  );
});
