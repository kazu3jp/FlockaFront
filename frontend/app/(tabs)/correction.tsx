import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, SectionList, StyleSheet, TextInput, View } from 'react-native';
import { Pressable } from '@/components/glass/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectionGridItem } from '@/components/collection/CollectionGridItem';
import { CollectionSkeleton, CollectionState } from '@/components/collection/CollectionStates';
import { ExchangeCardThumbnail } from '@/components/collection/ExchangeCardThumbnail';
import { AppText, GlassBackground, GlassIconButton, GlassSurface, Icon } from '@/components/glass';
import { colors, radii, SCREEN_GUTTER, spacing, TAB_BAR_SPACE, type as typeScale } from '@/constants/theme';
import { useCollection } from '@/hooks/useCollection';
import { useMyCards } from '@/hooks/useMyCards';
import type { CollectionItem } from '@/utils/api';

function groupByMonth(collection: CollectionItem[]) {
  const months = new Map<string, CollectionItem[]>();
  const ordered = collection
    .map(item => ({ item, date: new Date(item.created_at) }))
    .sort((a, b) => {
      const aTime = a.date.getTime();
      const bTime = b.date.getTime();
      if (Number.isNaN(aTime)) return Number.isNaN(bTime) ? 0 : 1;
      if (Number.isNaN(bTime)) return -1;
      return bTime - aTime;
    });

  for (const { item, date } of ordered) {
    const title = Number.isNaN(date.getTime()) ? '交換日不明' : `${date.getFullYear()}年${date.getMonth() + 1}月`;
    const cards = months.get(title) ?? [];
    cards.push(item);
    months.set(title, cards);
  }

  return Array.from(months, ([title, cards]) => ({
    title,
    data: Array.from({ length: Math.ceil(cards.length / 2) }, (_, index) => cards.slice(index * 2, index * 2 + 2)),
  }));
}

export default function Collection() {
  const { collection, loading, refreshing, error, onRefresh, retry } = useCollection();
  const { cards, onRefresh: refreshMyCards } = useMyCards();
  const [filterId, setFilterId] = useState<string | null>(null);
  const { top } = useSafeAreaInsets();
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const query = search.trim().normalize('NFKC').toLowerCase();
  const selectedId = cards.some(card => card.id === filterId) ? filterId : null;
  const filtered = useMemo(() => collection.filter(item =>
    (selectedId === null || item.my_card_id === selectedId) &&
    item.card.card_name.normalize('NFKC').toLowerCase().includes(query)
  ), [collection, selectedId, query]);
  const sections = useMemo(() => groupByMonth(filtered), [filtered]);
  const filters = [{ id: null, card_name: 'すべて', image_url: undefined, image_key: undefined }, ...cards];
  const firstMonth = sections[0]?.title;

  const toggleSearch = () => {
    setSearchOpen(!searchOpen);
    setSearch('');
  };

  // 空のときの表示（読み込み中は名刺の形だけを出す）
  const emptyState = loading
    ? <CollectionSkeleton />
    : error
      ? <CollectionState icon="refresh" title="アルバムを読み込めませんでした" message={error} actionLabel="もう一度読み込む" onAction={retry} />
      : query
        ? <CollectionState icon="search" title="見つかりませんでした" message={`「${search.trim()}」に一致する名刺はありません`} />
        : selectedId
          ? <CollectionState title="まだありません" message="この名刺で交換した名刺は、ここに並びます" />
          : <CollectionState title="まだ名刺がありません" message="交換した名刺は、ここに月ごとに並びます" actionLabel="名刺を交換する" onAction={() => router.navigate('/(tabs)/home')} />;

  return (
    <GlassBackground style={{ paddingTop: top + spacing.xs }}>
      <View style={styles.header}>
        <View style={styles.heading}>
          <AppText variant="display" accessibilityRole="header">アルバム</AppText>
          <AppText variant="caption" tone="muted">{loading || error ? ' ' : `${filtered.length}枚`}</AppText>
        </View>
        <GlassIconButton
          accessibilityLabel={searchOpen ? '検索を閉じる' : '名前で検索'}
          name={searchOpen ? 'close' : 'search'}
          onPress={toggleSearch}
        />
      </View>
      {searchOpen && (
        <GlassSurface radius={radii.pill} tone="soft" style={styles.search}>
          <Icon name="search" size={18} color={colors.mutedText} />
          <TextInput
            accessibilityLabel="名前で検索"
            placeholder="名前で検索"
            placeholderTextColor={colors.mutedText}
            value={search}
            onChangeText={setSearch}
            autoFocus
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            style={styles.searchInput}
          />
          {!!search && (
            <Pressable accessibilityRole="button" accessibilityLabel="入力を消す" hitSlop={8} onPress={() => setSearch('')} style={styles.clear}>
              <Icon name="close" size={16} color={colors.mutedText} strokeWidth={2} />
            </Pressable>
          )}
        </GlassSurface>
      )}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters} contentContainerStyle={styles.filterContent}>
        {filters.map(card => {
          const selected = selectedId === card.id;
          const content = (
            <>
              {card.id !== null && <ExchangeCardThumbnail imageUrl={card.image_url} imageKey={card.image_key} width={18} height={12} />}
              <AppText variant="captionBold" tone={selected ? 'inverse' : undefined} numberOfLines={1} style={styles.filterName}>
                {card.card_name}
              </AppText>
            </>
          );
          return (
            <Pressable
              key={card.id ?? 'all'}
              accessibilityRole="tab"
              accessibilityLabel={card.id === null ? 'すべて' : `${card.card_name}の名刺で交換した名刺`}
              accessibilityState={{ selected }}
              onPress={() => setFilterId(card.id)}
              style={({ pressed }) => pressed && styles.pressed}
            >
              {selected
                ? <View style={[styles.filter, styles.activeFilter]}>{content}</View>
                : <GlassSurface radius={radii.pill} tone="soft" intensity={0} style={styles.filter}>{content}</GlassSurface>}
            </Pressable>
          );
        })}
      </ScrollView>
      <SectionList
        sections={loading || error ? [] : sections}
        keyExtractor={row => row[0].id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
          void onRefresh();
          void refreshMyCards();
        }} tintColor={colors.text} colors={[colors.text]} />}
        renderSectionHeader={({ section }) => (
          <AppText variant="bodyBold" accessibilityRole="header" style={[styles.month, section.title === firstMonth && styles.firstMonth]}>
            {section.title}
          </AppText>
        )}
        renderItem={({ item: row }) => (
          <View style={styles.row}>
            {row.map(item => <CollectionGridItem key={item.id} item={item} showExchangeCard={selectedId === null} />)}
            {row.length === 1 && <View style={styles.emptyCell} />}
          </View>
        )}
        ListEmptyComponent={emptyState}
      />
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: SCREEN_GUTTER, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.sm },
  heading: { flexShrink: 1, gap: 2 },
  search: {
    marginHorizontal: SCREEN_GUTTER, marginTop: spacing.sm, height: 44,
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingLeft: spacing.sm, paddingRight: spacing.xs,
  },
  searchInput: {
    ...typeScale.body, flex: 1, height: 42,
    // Web のフォーカス枠を消す（面の縁で十分）
    ...({ outlineStyle: 'none' } as object),
  },
  clear: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  filters: { flexGrow: 0, flexShrink: 0, height: 40, marginTop: spacing.sm },
  filterContent: { paddingHorizontal: SCREEN_GUTTER, gap: spacing.xs, alignItems: 'center' },
  // モックの絞り込みのピル: 高さ 40・左右 12・名刺の見本 18x12
  filter: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12 },
  activeFilter: { borderRadius: radii.pill, backgroundColor: colors.text },
  filterName: { maxWidth: 128 },
  pressed: { opacity: 0.6 },
  // 中身はタブバーの下を通り、最後の行はスクロールの終わりでタブバーの上に出る
  list: { paddingHorizontal: SCREEN_GUTTER, paddingBottom: TAB_BAR_SPACE, flexGrow: 1 },
  month: { paddingTop: spacing.sm, paddingBottom: spacing.sm },
  firstMonth: { paddingTop: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  emptyCell: { flex: 1 },
});
