import { Ionicons } from '@expo/vector-icons';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectionGridItem } from '@/components/collection/CollectionGridItem';
import { CollectionState } from '@/components/collection/CollectionStates';
import { ExchangeCardThumbnail } from '@/components/collection/ExchangeCardThumbnail';
import { useImageTransition } from '@/components/collection/useImageTransition';
import { GlassBackground, GlassIconButton, GlassSurface, GlassTextField } from '@/components/glass';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { useCollection } from '@/hooks/useCollection';
import { useMyCards } from '@/hooks/useMyCards';
import type { CollectionItem } from '@/utils/api';

const normalize = (text: string) => text.normalize('NFKC').toLowerCase();

function indexCollection(collection: CollectionItem[]) {
  return collection
    .map(item => ({
      item,
      date: new Date(item.created_at),
      terms: [item.card.card_name, item.card.bio, item.memo, item.location_name]
        .filter((value): value is string => typeof value === 'string').map(normalize),
    }))
    .sort((a, b) => {
      const aTime = a.date.getTime();
      const bTime = b.date.getTime();
      if (Number.isNaN(aTime)) return Number.isNaN(bTime) ? 0 : 1;
      if (Number.isNaN(bTime)) return -1;
      return bTime - aTime;
    });
}

function groupByMonth(ordered: ReturnType<typeof indexCollection>) {
  const months = new Map<string, CollectionItem[]>();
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
  const { collection, filterId, select, loading, refreshing, error, onRefresh, retry } = useCollection();
  const { cards, isLoading: cardsLoading, onRefresh: refreshMyCards } = useMyCards();
  const transition = useImageTransition();
  const { top } = useSafeAreaInsets();
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');
  const query = useDeferredValue(normalize(search.trim()));
  const selectedId = cardsLoading || cards.some(card => card.id === filterId) ? filterId : null;
  const indexed = useMemo(() => indexCollection(collection), [collection]);
  const filtered = useMemo(() => indexed.filter(({ item, terms }) =>
    (selectedId === null || item.my_card_id === selectedId) &&
    (!query || terms.some(term => term.includes(query)))
  ), [indexed, selectedId, query]);
  const sections = useMemo(() => groupByMonth(filtered), [filtered]);
  const filters = [{ id: null, card_name: 'すべて', image_url: undefined, image_key: undefined }, ...cards];

  const renderRow = useCallback(({ item: row }: { item: CollectionItem[] }) => (
    <View style={styles.row}>
      {row.map(item => <CollectionGridItem key={item.id} item={item} showExchangeCard={selectedId === null} transition={transition} />)}
      {row.length === 1 && <View style={styles.emptyCell} />}
    </View>
  ), [selectedId, transition]);

  return (
    <GlassBackground style={{ paddingTop: top + spacing.sm }}>
      <View style={styles.header}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>アルバム</Text>
          {!loading && (!error || collection.length > 0) && <Text style={styles.count}>{filtered.length}枚</Text>}
        </View>
        <GlassIconButton
          accessibilityLabel={searchOpen ? '検索を閉じる' : '名刺を検索'}
          icon={<Ionicons name={searchOpen ? 'close' : 'search-outline'} size={22} color={colors.text} />}
          onPress={() => {
            setSearchOpen(!searchOpen);
            setSearch('');
          }}
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters} contentContainerStyle={styles.filterContent}>
        {filters.map(card => {
          const selected = selectedId === card.id;
          const Surface = selected ? View : GlassSurface;
          return (
            <Pressable
              key={card.id ?? 'all'}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => { void select(card.id); }}
              style={styles.filterTarget}
            >
              <Surface style={[styles.filter, selected && styles.activeFilter]}>
                {card.id !== null && <ExchangeCardThumbnail imageUrl={card.image_url} imageKey={card.image_key} />}
                <Text numberOfLines={1} style={[styles.filterName, selected && styles.activeFilterName]}>{card.card_name}</Text>
              </Surface>
            </Pressable>
          );
        })}
      </ScrollView>
      {searchOpen && (
        <GlassTextField
          label="名刺を検索"
          placeholder="名前・ひとこと・メモ・場所"
          value={search}
          onChangeText={setSearch}
          autoFocus
          autoCorrect={false}
          containerStyle={styles.search}
        />
      )}
      <SectionList
        sections={sections}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={7}
        keyExtractor={row => row[0].id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {
          void onRefresh();
          void refreshMyCards();
        }} tintColor={colors.text} colors={[colors.text]} />}
        renderSectionHeader={({ section }) => (
          <Text accessibilityRole="header" style={styles.month}>{section.title}</Text>
        )}
        renderItem={renderRow}
        ListHeaderComponent={error && collection.length > 0 && filtered.length > 0 ? <CollectionState message={error} onRetry={retry} /> : null}
        ListEmptyComponent={
          <CollectionState
            loading={loading}
            message={error ?? (loading ? 'アルバムを読み込み中…' : query ? '一致する名刺がありません。別の言葉で検索してください。' : selectedId ? 'この名刺で交換した名刺がありません。「すべて」で表示できます。' : 'まだ交換した名刺がありません。「交換」タブから名刺を交換できます。')}
            album
            onRetry={error && !loading ? retry : undefined}
          />
        }
      />
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  header: { marginHorizontal: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { flexShrink: 1 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.text },
  count: { fontFamily: fonts.regular, fontSize: 13, color: colors.mutedText },
  filters: { flexGrow: 0, marginTop: spacing.sm },
  filterContent: { paddingHorizontal: spacing.md, gap: 6 },
  filterTarget: { minHeight: 44, justifyContent: 'center' },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 34, borderRadius: radii.pill },
  activeFilter: { backgroundColor: colors.text, borderColor: colors.text, borderWidth: 1 },
  filterName: { maxWidth: 128, fontFamily: fonts.bold, color: colors.text, fontSize: 13 },
  activeFilterName: { color: colors.white },
  search: { marginHorizontal: spacing.md, marginTop: spacing.sm },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.md, flexGrow: 1 },
  month: { marginTop: spacing.md, marginBottom: spacing.xs, fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  row: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.xs },
  emptyCell: { flex: 1 },
});
