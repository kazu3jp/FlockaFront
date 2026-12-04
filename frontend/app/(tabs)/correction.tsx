import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectionGridItem } from '@/components/collection/CollectionGridItem';
import { CollectionState } from '@/components/collection/CollectionStates';
import { ExchangeCardThumbnail } from '@/components/collection/ExchangeCardThumbnail';
import { GlassBackground, GlassIconButton, GlassSurface, GlassTextField } from '@/components/glass';
import { colors, fonts, radii, spacing, TAB_BAR_SPACE } from '@/constants/theme';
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

  return (
    <GlassBackground style={{ paddingTop: top + spacing.sm }}>
      <View style={styles.header}>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title}>アルバム</Text>
          {!loading && !error && <Text style={styles.count}>{filtered.length}枚</Text>}
        </View>
        <GlassIconButton
          accessibilityLabel={searchOpen ? '検索を閉じる' : '名前で検索'}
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
              onPress={() => setFilterId(card.id)}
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
          label="名刺の名前"
          placeholder="名前で検索"
          value={search}
          onChangeText={setSearch}
          autoFocus
          autoCorrect={false}
          containerStyle={styles.search}
        />
      )}
      <SectionList
        sections={loading || error ? [] : sections}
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
        renderItem={({ item: row }) => (
          <View style={styles.row}>
            {row.map(item => <CollectionGridItem key={item.id} item={item} showExchangeCard={selectedId === null} />)}
            {row.length === 1 && <View style={styles.emptyCell} />}
          </View>
        )}
        ListEmptyComponent={
          <CollectionState
            loading={loading}
            message={error ?? (loading ? 'アルバムを読み込み中…' : query ? '名前に一致する名刺はありません' : selectedId ? 'この名刺で交換した名刺はありません' : 'まだ交換した名刺はありません')}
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
  filter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 34, borderRadius: radii.pill },
  activeFilter: { backgroundColor: colors.text, borderColor: colors.text, borderWidth: 1 },
  filterName: { maxWidth: 128, fontFamily: fonts.bold, color: colors.text, fontSize: 13 },
  activeFilterName: { color: colors.white },
  search: { marginHorizontal: spacing.md, marginTop: spacing.sm },
  list: { paddingHorizontal: spacing.md, paddingBottom: TAB_BAR_SPACE, flexGrow: 1 },
  month: { marginTop: spacing.md, marginBottom: spacing.xs, fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  row: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.xs },
  emptyCell: { flex: 1 },
});
