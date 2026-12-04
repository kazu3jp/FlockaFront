import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { FlatList, View, useWindowDimensions, type ListRenderItem } from 'react-native';
import type { Card } from '@/utils/api';
import { AddCardButton } from './AddCardButton';
import { HOME_CARD_SPACING, HOME_CARD_WIDTH } from './cardSize';
import { MyCardItem } from './MyCardItem';

type CarouselItem = { type: 'add' } | { type: 'card'; card: Card };

type MyCardCarouselProps = {
  cards: Card[];
  selectedId: string | null;
  onSelect: (cardId: string) => void;
  isLoading: boolean;
};

const ITEM_WIDTH = HOME_CARD_WIDTH + HOME_CARD_SPACING;

const Separator = () => <View style={{ width: HOME_CARD_SPACING }} />;

/** 横スクロールの名刺一覧（先頭は「新しい名刺を作成」ボタン） */
export const MyCardCarousel = memo(function MyCardCarousel({ cards, selectedId, onSelect, isLoading }: MyCardCarouselProps) {
  const { width } = useWindowDimensions();
  const list = useRef<FlatList<CarouselItem>>(null);
  const items = useMemo<CarouselItem[]>(
    () => [{ type: 'add' }, ...cards.map((card) => ({ type: 'card' as const, card }))],
    [cards]
  );

  const selectedIndex = items.findIndex((item) => item.type === 'card' && item.card.id === selectedId);

  const scrollToSelected = useCallback(() => {
    if (isLoading || selectedIndex < 0) return;
    list.current?.scrollToOffset({ offset: selectedIndex * ITEM_WIDTH, animated: false });
  }, [isLoading, selectedIndex]);
  useEffect(scrollToSelected, [scrollToSelected]);

  if (isLoading) return null;

  // 1枚のときは、スワイプで追加ボタンを開けるまま、隣の枠だけを隠す。
  const viewportWidth = cards.length === 1 ? Math.min(width, ITEM_WIDTH) : width;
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
        onPress={() => onSelect(item.card.id)}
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
      onMomentumScrollEnd={({ nativeEvent }) => {
        const item = items[Math.round(nativeEvent.contentOffset.x / ITEM_WIDTH)];
        if (item?.type === 'card' && item.card.id !== selectedId) onSelect(item.card.id);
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
