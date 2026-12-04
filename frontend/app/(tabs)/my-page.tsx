import { CardPhoto } from '@/components/card/CardPhoto';
import { GlassBackground, GlassIconButton, GlassSurface, SecondaryButton } from '@/components/glass';
import { colors, fonts, spacing } from '@/constants/theme';
import { useAuth } from '@/contexts/AuthContext';
import { useMyCards } from '@/hooks/useMyCards';
import { confirmAlert } from '@/utils/alert';
import { apiClient, type Card } from '@/utils/api';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { memo } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const CardRow = memo(function CardRow({ card }: { card: Card }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${card.card_name}を編集`}
      style={({ pressed }) => pressed && styles.pressed}
      onPress={() => router.push({ pathname: '/edit-card', params: { id: card.id } })}>
      <CardPhoto
        uri={apiClient.resolveCardImageUrl(card.image_url, card.image_key)}
        fallbackSource={require('../../assets/images/sample-profile-card.png')}
      />
      <Text style={styles.cardName}>{card.card_name}</Text>
    </Pressable>
  );
});

const renderCard = ({ item }: { item: Card }) => <CardRow card={item} />;
const cardKey = (card: Card) => card.id;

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
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text accessibilityRole="header" style={styles.title}>マイページ</Text>
              <View style={styles.heading}>
                <Text accessibilityRole="header" style={styles.sectionTitle}>自分の名刺</Text>
                <GlassIconButton
                  accessibilityLabel="名刺を作成"
                  icon={<Ionicons name="add" size={24} color={colors.text} />}
                  onPress={() => router.push('/create-card')}
                />
              </View>
            </View>
          }
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={isLoading ? <ActivityIndicator color={colors.text} /> : <Text style={styles.detail}>名刺がありません</Text>}
          ListFooterComponent={
            <View style={styles.account}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>アカウント</Text>
              <GlassSurface style={styles.email}>
                <Text style={styles.detail}>{user?.email ?? ''}</Text>
              </GlassSurface>
              <SecondaryButton label="ログアウト" onPress={handleLogout} />
            </View>
          }
        />
      </SafeAreaView>
    </GlassBackground>
  );
}

const CardSeparator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: spacing.md },
  separator: { height: spacing.sm },
  listHeader: { gap: spacing.sm, marginBottom: spacing.sm },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.text, fontFamily: fonts.bold, fontSize: 28 },
  sectionTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 20 },
  detail: { color: colors.secondaryText, fontFamily: fonts.regular, fontSize: 16 },
  cardName: { color: colors.text, fontFamily: fonts.bold, fontSize: 16, marginTop: spacing.xs },
  account: { gap: spacing.sm, marginTop: spacing.lg },
  email: { padding: spacing.sm },
  pressed: { opacity: 0.7 },
});
