import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectionCardImage } from '@/components/collection/CollectionGridItem';
import { CollectionState } from '@/components/collection/CollectionStates';
import { ExchangeCardThumbnail } from '@/components/collection/ExchangeCardThumbnail';
import {
  AppText, Chip, GlassBackground, GlassIconButton, GlassSurface, GlassTextField, Icon,
  MeishiCard, PrimaryButton, ScreenHeader, Sheet, TextButton,
} from '@/components/glass';
import { colors, radii, SCREEN_GUTTER, spacing, type as typeScale } from '@/constants/theme';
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

/** 2026.11.09 の形にする */
function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '交換日不明';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

export default function CardDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [exchangeData, setExchangeData] = useState<CollectionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [menuVisible, setMenuVisible] = useState(false);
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

  // コレクション削除処理（「…」メニューから、確認してから消す）
  const handleDeleteExchange = () => {
    setMenuVisible(false);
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

  const links = Array.isArray(exchangeData?.card.links) ? exchangeData.card.links : [];
  const imageUri = exchangeData
    ? apiClient.resolveCardImageUrl(exchangeData.card.image_url, exchangeData.card.image_key)
    : undefined;
  const cardWidth = Math.min(width - SCREEN_GUTTER * 2, 400);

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
      {/* 名刺の画像を大きくぼかして地に敷く（モックの「名刺から取った色の写真」） */}
      {!!imageUri && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} contentFit="cover" blurRadius={40} cachePolicy="memory-disk" />
          <View style={[StyleSheet.absoluteFill, styles.wash]} />
        </View>
      )}
      <LinearGradient pointerEvents="none" colors={['rgba(17,17,19,0.22)', 'rgba(17,17,19,0)']} style={[styles.topShade, { height: insets.top + 160 }]} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.hero, { paddingTop: insets.top + spacing.xs + 44 + spacing.lg }]}>
          <View style={{ width: cardWidth }}>
            {exchangeData
              ? <CollectionCardImage card={exchangeData.card} size="lg" priority="high" />
              : <MeishiCard size="lg" width="fill" />}
          </View>
        </View>

        <GlassSurface radius={radii.sheet} intensity={0} style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
          {loading ? (
            <View style={styles.skeleton} accessible accessibilityLabel="名刺を読み込み中" accessibilityRole="progressbar">
              <View style={[styles.bar, { width: '55%', height: 36 }]} />
              <View style={[styles.bar, { width: '35%' }]} />
              <View style={[styles.bar, { width: '80%', marginTop: spacing.md }]} />
            </View>
          ) : error || !exchangeData ? (
            <CollectionState
              icon="album"
              title="名刺を開けませんでした"
              message={error ?? '名刺が見つかりません'}
              actionLabel="アルバムに戻る"
              onAction={goBack}
            />
          ) : (
            <>
              <View style={styles.identity}>
                <View style={styles.nameBlock}>
                  <AppText variant="display" accessibilityRole="header" style={styles.name}>{exchangeData.card.card_name}</AppText>
                  {!!exchangeData.card.bio && <AppText tone="secondary">{exchangeData.card.bio}</AppText>}
                </View>
                <GlassIconButton
                  accessibilityLabel={exchangeData.memo ? 'メモを編集' : 'メモを書く'}
                  name="edit"
                  variant="solid"
                  size={60}
                  onPress={openMemo}
                />
              </View>

              {links.length > 0 && (
                <View style={styles.links}>
                  {links.map((link, index) => (
                    <Chip
                      key={index}
                      icon="link"
                      label={link.title || link.url}
                      accessibilityRole="link"
                      onPress={() => {
                        Linking.openURL(link.url).catch(() => Alert.alert('リンクを開けませんでした'));
                      }}
                    />
                  ))}
                </View>
              )}

              {!!exchangeData.my_card_name && (
                <View style={styles.exchangeCard}>
                  <ExchangeCardThumbnail imageUrl={exchangeData.my_card_image_url} />
                  <AppText variant="caption" numberOfLines={1} style={styles.shrink}>
                    <AppText variant="captionBold">{exchangeData.my_card_name}</AppText> の名刺で交換
                  </AppText>
                </View>
              )}

              <View style={styles.metadata}>
                <View style={styles.metadataItem}>
                  <Icon name="calendar" size={18} />
                  <AppText numberOfLines={1} style={styles.shrink}>{formatDate(exchangeData.created_at)}</AppText>
                </View>
                <View style={styles.metadataItem}>
                  <Icon name="pin" size={18} />
                  <AppText numberOfLines={1} tone={exchangeData.location_name ? undefined : 'muted'} style={styles.shrink}>
                    {exchangeData.location_name || '場所なし'}
                  </AppText>
                </View>
              </View>

              {exchangeData.memo
                ? <AppText style={styles.memo}>{exchangeData.memo}</AppText>
                : <AppText tone="muted">メモはまだありません</AppText>}
            </>
          )}
        </GlassSurface>
      </ScrollView>

      <ScreenHeader
        onBack={goBack}
        backLabel="アルバムに戻る"
        center={<AppText variant="label" tone="default">FLOCKA</AppText>}
        right={exchangeData && (
          <GlassIconButton
            accessibilityLabel="その他"
            name="more"
            disabled={deleting}
            onPress={() => setMenuVisible(true)}
          />
        )}
        style={[styles.header, { top: insets.top + spacing.xs }]}
      />

      {/* 「…」メニュー: 削除はここにだけ置き、押すと確認を出す */}
      <Sheet visible={menuVisible} onClose={() => setMenuVisible(false)} style={styles.menu}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="コレクションから削除"
          onPress={handleDeleteExchange}
          style={({ pressed }) => [styles.menuItem, pressed && styles.pressed]}
        >
          <Icon name="trash" size={20} color={colors.danger} />
          <AppText variant="bodyBold" tone="danger">コレクションから削除</AppText>
        </Pressable>
        <TextButton label="キャンセル" tone="muted" onPress={() => setMenuVisible(false)} />
      </Sheet>

      <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={closeMemo}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <GlassSurface radius={radii.panel} style={styles.editor} accessibilityViewIsModal>
            <GlassTextField
              label="メモ"
              placeholder="どこで、どんな話をした？"
              value={memo}
              onChangeText={setMemo}
              multiline
              autoFocus
              editable={!updating}
              style={styles.input}
            />
            <PrimaryButton label="保存" loading={updating} onPress={handleUpdateMemo} />
            <TextButton label="キャンセル" tone="muted" disabled={updating} onPress={closeMemo} />
          </GlassSurface>
        </KeyboardAvoidingView>
      </Modal>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  // ぼかした名刺の色を淡くして、文字とすりガラスが読めるようにする
  wash: { backgroundColor: colors.background, opacity: 0.45 },
  topShade: { position: 'absolute', top: 0, left: 0, right: 0 },
  header: { position: 'absolute', left: 0, right: 0 },
  content: { flexGrow: 1 },
  // 名刺を上の空きの中央に置く。シートの角丸の分だけ下に余白を足す
  hero: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: spacing.lg + radii.sheet, minHeight: 320 },
  sheet: {
    marginTop: -radii.sheet,
    borderBottomLeftRadius: 0, borderBottomRightRadius: 0,
    borderLeftWidth: 0, borderRightWidth: 0, borderBottomWidth: 0,
    paddingTop: spacing.lg, paddingHorizontal: SCREEN_GUTTER, gap: spacing.md,
  },
  identity: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  nameBlock: { flex: 1, gap: spacing.xxs },
  // モックの名前は 36/700。文字の段階の display（28）を大きくして使う
  name: { fontSize: 36, lineHeight: 44, letterSpacing: 0.5 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  exchangeCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  shrink: { flexShrink: 1 },
  metadata: {
    flexDirection: 'row', paddingVertical: spacing.sm,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.hairline,
  },
  metadataItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingRight: spacing.xs },
  memo: { color: colors.body, lineHeight: 26 },
  skeleton: { gap: spacing.xs, paddingBottom: spacing.xl },
  bar: { height: 18, borderRadius: radii.cardSm, backgroundColor: colors.mist },
  menu: { gap: spacing.xs },
  menuItem: {
    height: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm,
    borderRadius: radii.field, backgroundColor: colors.glassSoft,
  },
  pressed: { opacity: 0.6 },
  overlay: { flex: 1, justifyContent: 'center', padding: SCREEN_GUTTER, backgroundColor: colors.scrim },
  editor: { width: '100%', maxWidth: 480, alignSelf: 'center', padding: spacing.md, gap: spacing.sm, backgroundColor: colors.background },
  input: { ...typeScale.body, minHeight: 120, paddingVertical: spacing.sm, textAlignVertical: 'top' },
});
