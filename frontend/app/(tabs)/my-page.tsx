import { AppText, GlassBackground, GlassIconButton, Icon, MeishiCard, TextButton } from '@/components/glass';
import { CARD_ASPECT_RATIO } from '@/constants/card';
import { colors, radii, SCREEN_GUTTER, spacing, TAB_BAR_SPACE } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useMyCards } from '@/hooks/useMyCards';
import { confirmAlert } from '@/utils/alert';
import { apiClient, type Card } from '@/utils/api';
import { router } from 'expo-router';
import { memo } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/glass/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';

const createCard = () => router.push('/create-card');

/** 名刺 1 枚の行（一覧は FlatList で、見えている分だけ描く） */
const CardRow = memo(function CardRow({ card, index }: { card: Card; index: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${card.card_name}を編集`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/edit-card', params: { id: card.id } })}>
      <MeishiCard
        uri={apiClient.resolveCardImageUrl(card.image_url, card.image_key)}
        width="fill"
        accessibilityLabel={card.card_name}
        priority={index < 2 ? 'high' : 'normal'}
      />
      <AppText variant="captionBold" numberOfLines={1} style={styles.cardName}>{card.card_name}</AppText>
    </Pressable>
  );
});

const renderCard = ({ item, index }: { item: Card; index: number }) => <CardRow card={item} index={index} />;
const cardKey = (card: Card) => card.id;
const CardSeparator = () => <View style={styles.separator} />;

export default function MyPage() {
  const { logout, user } = useAuth();
  const { cards, isLoading, refreshing, onRefresh } = useMyCards();

  const handleLogout = () => {
    confirmAlert({
      title: 'ログアウト確認',
      message: 'ログアウトしますか？',
      confirmText: 'ログアウト',
      onConfirm: async () => {
        try {
          await logout();
          router.replace('/');
        } catch (error) {
          console.error('Logout error:', error);
          Alert.alert('エラー', 'ログアウトに失敗しました。');
        }
      },
    });
  };

  return (
    <GlassBackground>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
        <FlatList
          data={cards}
          renderItem={renderCard}
          keyExtractor={cardKey}
          ItemSeparatorComponent={CardSeparator}
          initialNumToRender={3}
          windowSize={5}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListHeaderComponent={
            // 見出し（モック Album.dc.html と同じ形: 大見出し＋枚数、右に丸ボタン）
            <View style={styles.header}>
              <View style={styles.heading}>
                <AppText variant="display">マイページ</AppText>
                {/* 読み込み中・0 枚は枚数を出さない（高さは保って見出しを動かさない） */}
                <AppText variant="caption" tone="muted">{cards.length ? `自分の名刺 ${cards.length}枚` : ' '}</AppText>
              </View>
              <GlassIconButton accessibilityLabel="名刺を作成" name="plus" onPress={createCard} />
            </View>
          }
          ListEmptyComponent={isLoading ? <ActivityIndicator color={colors.text} style={styles.loading} /> : <EmptyCard />}
          // アカウントは下の方に小さく
          ListFooterComponent={
            <View style={styles.account}>
              {!!user?.email && <AppText variant="caption" tone="muted" numberOfLines={1}>{user.email}</AppText>}
              <TextButton label="ログアウト" tone="muted" icon="logout" onPress={handleLogout} />
            </View>
          }
          ListFooterComponentStyle={styles.footer}
        />
      </SafeAreaView>
    </GlassBackground>
  );
}

/** 名刺が 0 枚のとき。名刺の形の点線の枠を押すと作成へ */
function EmptyCard() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="名刺をつくる"
      onPress={createCard}
      style={({ pressed }) => [styles.empty, pressed && styles.pressed]}>
      <Icon name="plus" size={24} strokeWidth={1.8} />
      <AppText variant="bodyBold">名刺をつくる</AppText>
      <AppText variant="caption" tone="muted">写真を 1 枚選ぶだけで、交換に使えます</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: SCREEN_GUTTER,
    paddingTop: spacing.sm,
    paddingBottom: TAB_BAR_SPACE,
  },
  header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: spacing.md },
  heading: { gap: 2 },
  separator: { height: spacing.md },
  footer: { marginTop: 'auto' },
  loading: { marginTop: spacing.xl },
  card: { gap: spacing.xs },
  cardName: { paddingHorizontal: spacing.xxs },
  empty: {
    aspectRatio: CARD_ASPECT_RATIO,
    borderRadius: radii.card,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.inactive,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  account: { paddingTop: spacing.xl, alignItems: 'center' },
  pressed: { opacity: 0.7 },
});
