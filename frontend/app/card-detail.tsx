import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectionCardImage } from '@/components/collection/CollectionGridItem';
import { CollectionState } from '@/components/collection/CollectionStates';
import { ExchangeCardThumbnail } from '@/components/collection/ExchangeCardThumbnail';
import { GlassBackground, GlassIconButton, GlassSurface, GlassTextField, PrimaryButton, SecondaryButton } from '@/components/glass';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { confirmAlert } from '@/utils/alert';
import { apiClient, type CollectionItem } from '@/utils/api';
import { getErrorMessage } from '@/utils/errors';

function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/correction');
  }
}

export default function CardDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [exchangeData, setExchangeData] = useState<CollectionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [memo, setMemo] = useState<string>("");
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // データ取得
  useEffect(() => {
    const fetchExchangeDetail = async () => {
      if (!id) {
        setError('交換IDが指定されていません');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        // 一旦コレクション一覧を取得して、該当するアイテムを探す
        // (個別エンドポイントが404のため)
        const collections = await apiClient.getCollection();
        const targetExchange = collections.find(item => item.id === id);

        if (!targetExchange) {
          setError('指定されたカードが見つかりません');
          return;
        }

        setExchangeData(targetExchange);
        setMemo(targetExchange.memo || "");
      } catch (err) {
        console.error('交換詳細の取得に失敗しました:', err);
        setError(getErrorMessage(err, 'データの取得に失敗しました'));
      } finally {
        setLoading(false);
      }
    };

    fetchExchangeDetail();
  }, [id]);

  // メモ更新処理
  const handleUpdateMemo = async () => {
    if (!id || !exchangeData) return;

    try {
      setUpdating(true);

      // APIでメモを更新
      await apiClient.updateExchangeMemo(id, memo);

      // ローカル状態も更新
      setExchangeData({ ...exchangeData, memo });

      setModalVisible(false);
      Alert.alert('成功', 'メモを更新しました。');
    } catch (err) {
      console.error('メモの更新に失敗しました:', err);
      Alert.alert('エラー', 'メモの更新に失敗しました。もう一度お試しください。');
    } finally {
      setUpdating(false);
    }
  };

  // コレクション削除処理
  const handleDeleteExchange = () => {
    confirmAlert({
      title: 'コレクションから削除',
      message: 'この名刺をコレクションから削除しますか？\nこの操作は取り消せません。',
      confirmText: '削除',
      onConfirm: async () => {
        try {
          setDeleting(true);
          await apiClient.deleteExchange(id);
          Alert.alert('削除完了', 'コレクションから削除しました。', [
            {
              text: 'OK',
              onPress: goBack
            }
          ]);
        } catch (err) {
          console.error('交換の削除に失敗しました:', err);
          Alert.alert('エラー', '削除に失敗しました。もう一度お試しください。');
        } finally {
          setDeleting(false);
        }
      },
    });
  };

  const date = exchangeData && new Date(exchangeData.created_at);
  const exchangeDate = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('ja-JP') : '交換日不明';

  const links = Array.isArray(exchangeData?.card.links) ? exchangeData.card.links : [];

  const openMemo = () => {
    setMemo(exchangeData?.memo ?? '');
    setModalVisible(true);
  };

  const closeMemo = () => {
    if (!updating) setModalVisible(false);
  };

  return (
    <GlassBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.sm }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.toolbar}>
          <GlassIconButton
            accessibilityLabel="アルバムに戻る"
            icon={<Ionicons name="chevron-back" size={22} color={colors.text} />}
            onPress={goBack}
          />
        </View>
        {loading || error || !exchangeData ? (
          <View style={styles.hero}>
            <CollectionState loading={loading} message={error ?? (loading ? '名刺を読み込み中…' : '名刺が見つかりません')} />
          </View>
        ) : (
          <>
            <View style={styles.hero}>
              <CollectionCardImage card={exchangeData.card} />
            </View>
            <GlassSurface radius={radii.sheet} style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
              <View style={styles.identity}>
                <View style={styles.nameBlock}>
                  <Text accessibilityRole="header" style={styles.name}>{exchangeData.card.card_name}</Text>
                  {!!exchangeData.card.bio && <Text style={styles.body}>{exchangeData.card.bio}</Text>}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="メモを編集"
                  style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
                  onPress={openMemo}
                >
                  <Ionicons name="create-outline" size={24} color={colors.white} />
                </Pressable>
              </View>
              {links.length > 0 && (
                <View style={styles.links}>
                  {links.map((link, index) => (
                    <Pressable
                      accessibilityRole="link"
                      key={index}
                      onPress={() => {
                        Linking.openURL(link.url).catch(() => Alert.alert('リンクを開けませんでした'));
                      }}
                    >
                      <GlassSurface radius={radii.pill} style={styles.link}>
                        <Ionicons name="link-outline" size={16} color={colors.text} />
                        <Text style={styles.linkLabel}>{link.title}</Text>
                      </GlassSurface>
                    </Pressable>
                  ))}
                </View>
              )}
              {!!exchangeData.my_card_name && (
                <View style={styles.exchangeCard}>
                  <ExchangeCardThumbnail imageUrl={exchangeData.my_card_image_url} />
                  <Text numberOfLines={1} style={[styles.body, styles.metadataText]}>
                    <Text style={styles.linkLabel}>{exchangeData.my_card_name}</Text> の名刺で交換
                  </Text>
                </View>
              )}
              <View style={styles.metadata}>
                <View style={styles.metadataItem}>
                  <Ionicons name="calendar-outline" size={18} color={colors.text} />
                  <Text style={[styles.body, styles.metadataText]}>{exchangeDate}</Text>
                </View>
                <View style={styles.metadataItem}>
                  <Ionicons name="location-outline" size={18} color={colors.text} />
                  <Text style={[styles.body, styles.metadataText]}>{exchangeData.location_name || '場所未登録'}</Text>
                </View>
              </View>
              <View style={styles.memo}>
                <Text style={styles.linkLabel}>メモ</Text>
                <Text style={styles.body}>{exchangeData.memo || 'メモはありません'}</Text>
              </View>
              <SecondaryButton label="コレクションから削除" loading={deleting} onPress={handleDeleteExchange} />
            </GlassSurface>
          </>
        )}
      </ScrollView>
      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={closeMemo}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <GlassSurface style={styles.editor} accessibilityViewIsModal>
            <GlassTextField
              label="メモ"
              placeholder="メモを入力"
              value={memo}
              onChangeText={setMemo}
              multiline
              editable={!updating}
              style={styles.input}
            />
            <PrimaryButton label="保存" loading={updating} onPress={handleUpdateMemo} />
            <SecondaryButton label="キャンセル" disabled={updating} onPress={closeMemo} />
          </GlassSurface>
        </KeyboardAvoidingView>
      </Modal>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  toolbar: { paddingHorizontal: spacing.md, alignItems: 'flex-start' },
  hero: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  sheet: {
    flexGrow: 1, borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
    paddingTop: spacing.lg, paddingHorizontal: spacing.md, gap: spacing.md,
  },
  identity: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  nameBlock: { flex: 1, gap: spacing.xs },
  name: { fontFamily: fonts.bold, fontSize: 36, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 15, color: colors.secondaryText, lineHeight: 24 },
  edit: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.75 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  linkLabel: { fontFamily: fonts.bold, color: colors.text },
  exchangeCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  metadata: {
    flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.sm,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.inactive,
  },
  metadataItem: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  metadataText: { flexShrink: 1 },
  memo: { gap: spacing.xs },
  overlay: { flex: 1, justifyContent: 'center', padding: spacing.md, backgroundColor: 'rgba(17,17,19,0.26)' },
  editor: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: spacing.md, gap: spacing.sm, backgroundColor: colors.background },
  input: { minHeight: 112, paddingVertical: spacing.xs, textAlignVertical: 'top' },
});
