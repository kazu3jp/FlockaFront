import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Alert, Linking, Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Pressable } from '@/components/glass/Pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectionCardImage } from '@/components/collection/CollectionGridItem';
import { CollectionState } from '@/components/collection/CollectionStates';
import { KeyboardAvoidingArea } from '@/components/layout/KeyboardAvoidingArea';
import { ExchangeCardThumbnail } from '@/components/collection/ExchangeCardThumbnail';
import { useImageTransition } from '@/components/collection/useImageTransition';
import {
  AppText, CardBackdrop, Chip, GlassBackground, GlassIconButton, GlassSurface, GlassTextField, Icon,
  MeishiCard, PrimaryButton, ScreenHeader, Sheet, TextButton,
} from '@/components/glass';
import { colors, radii, SCREEN_GUTTER, spacing, type as typeScale } from '@/constants/theme';
import { confirmAlert } from '@/utils/alert';
import { useAlbumStore } from '@/hooks/useCollection';
import { apiClient } from '@/utils/api';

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
  // 別の名刺に替わったら中身ごと作り直す（メモの下書きや画像の状態を持ち越さない）
  return <DetailContent key={id} id={id} />;
}

const MEMO_STATUS = {
  pending: '保存待ち…',
  saving: '保存中…',
  saved: '保存済み',
  failed: 'メモを保存できませんでした。通信を確認して再試行してください。',
} as const;

function DetailContent({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const transition = useImageTransition();
  // アルバムで端末に残した一覧から、すぐに出す（無ければ取りに行く）
  const { store, collection } = useAlbumStore();
  const exchangeData = collection.find(item => item.id === id);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  // メモは入力を止めて 0.65 秒で自動保存する
  const [draft, setDraft] = useState<string>();
  const [status, setStatus] = useState<keyof typeof MEMO_STATUS>();
  const [deleting, setDeleting] = useState(false);
  const deleteInProgress = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const editVersion = useRef(0);
  useEffect(() => () => { clearTimeout(timer.current); }, [store]);
  const memo = draft ?? store.drafts.get(id) ?? exchangeData?.memo ?? '';

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const load = async () => {
      await store.hydrate();
      if (!active) return;
      try {
        if (id && !store.getSnapshot().collection.some(item => item.id === id)) await store.refresh();
      } catch {
        if (active) setError('名刺を読み込めませんでした。通信を確認して再試行してください。');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [attempt, id, store]);

  const saveMemo = (value: string) => {
    clearTimeout(timer.current);
    timer.current = undefined;
    const version = ++editVersion.current;
    setStatus('saving');
    void store.saveMemo(id, value).then(saved => {
      if (!saved || editVersion.current !== version) return;
      setStatus('saved');
      void Haptics.selectionAsync().catch(() => {});
    }).catch(() => {
      if (editVersion.current === version) setStatus('failed');
    });
  };

  const changeMemo = (value: string) => {
    setDraft(value);
    store.drafts.set(id, value);
    editVersion.current += 1;
    setStatus('pending');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveMemo(value), 650);
  };

  // コレクション削除処理（「…」メニューから、確認してから消す）。消したら一覧からもすぐ消える
  const handleDeleteExchange = () => {
    setMenuVisible(false);
    confirmAlert({
      title: 'コレクションから削除',
      message: 'この名刺をコレクションから削除しますか？\nこの操作は取り消せません。',
      confirmText: '削除',
      onConfirm: async () => {
        if (deleteInProgress.current) return;
        deleteInProgress.current = true;
        setDeleting(true);
        try {
          await store.remove(id);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          goBack();
        } catch {
          Alert.alert('削除できませんでした', '通信を確認して再試行してください。');
        } finally {
          deleteInProgress.current = false;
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
    // 前に保存できなかった下書きが残っていれば、そのことを知らせる
    if (!status && store.drafts.has(id)) setStatus('failed');
    setModalVisible(true);
  };

  // 閉じるときに保存待ちのメモがあれば、すぐに保存する
  const closeMemo = () => {
    if (timer.current) saveMemo(memo);
    setModalVisible(false);
  };

  return (
    <GlassBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <CardBackdrop uri={imageUri} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <View style={[styles.hero, { paddingTop: insets.top + spacing.xs + 44 + spacing.lg }]}>
          <View style={{ width: cardWidth }}>
            {exchangeData
              ? <CollectionCardImage card={exchangeData.card} size="lg" priority="high" transition={transition} />
              : <MeishiCard size="lg" width="fill" />}
          </View>
        </View>

        <GlassSurface radius={radii.sheet} intensity={0} style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]}>
          {loading && !exchangeData ? (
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
              actionLabel={error ? 'もう一度読み込む' : 'アルバムに戻る'}
              onAction={error ? () => setAttempt(value => value + 1) : goBack}
            />
          ) : (
            <>
              <View style={styles.identity}>
                <View style={styles.nameBlock}>
                  <AppText variant="hero">{exchangeData.card.card_name}</AppText>
                  {!!exchangeData.card.bio && <AppText tone="secondary">{exchangeData.card.bio}</AppText>}
                </View>
                <GlassIconButton
                  accessibilityLabel={exchangeData.memo ? 'メモを編集' : 'メモを書く'}
                  name="edit"
                  variant="solid"
                  size={60}
                  disabled={deleting}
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
                        Linking.openURL(link.url).catch(() => Alert.alert('リンクを開けませんでした', 'リンク先を確認してください。'));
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

              {memo
                ? <AppText style={styles.memo}>{memo}</AppText>
                : <AppText tone="muted">メモはまだありません</AppText>}
              {!!status && !modalVisible && (
                <AppText variant="caption" tone={status === 'failed' ? 'danger' : 'muted'} accessibilityLiveRegion="polite">{MEMO_STATUS[status]}</AppText>
              )}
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
            disabled={deleting || status === 'pending' || status === 'saving'}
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

      <Modal visible={modalVisible} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={closeMemo}>
        {/* Android のモーダルは画面がずれない（pan が効かない）ので、下を空けて保存・キャンセルを見せる */}
        <KeyboardAvoidingArea style={styles.overlay}>
          <GlassSurface radius={radii.panel} style={styles.editor} accessibilityViewIsModal>
            <GlassTextField
              label="メモ"
              placeholder="どこで、どんな話をした？"
              value={memo}
              onChangeText={changeMemo}
              multiline
              autoFocus
              style={styles.input}
            />
            {/* 入力を止めると自動で保存する。保存の様子をここに出す */}
            <AppText variant="caption" tone={status === 'failed' ? 'danger' : 'muted'} accessibilityLiveRegion="polite" style={styles.memoStatus}>
              {status ? MEMO_STATUS[status] : '入力すると自動で保存します'}
            </AppText>
            {status === 'failed' && <TextButton label="再試行" onPress={() => saveMemo(memo)} />}
            <PrimaryButton label="完了" onPress={closeMemo} />
          </GlassSurface>
        </KeyboardAvoidingArea>
      </Modal>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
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
  memoStatus: { marginTop: -spacing.xs },
  input: { ...typeScale.body, minHeight: 120, paddingVertical: spacing.sm, textAlignVertical: 'top' },
});
