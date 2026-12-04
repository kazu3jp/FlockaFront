import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, View, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CollectionCardImage } from '@/components/collection/CollectionGridItem';
import { CollectionState } from '@/components/collection/CollectionStates';
import { ExchangeCardThumbnail } from '@/components/collection/ExchangeCardThumbnail';
import { useImageTransition } from '@/components/collection/useImageTransition';
import { GlassBackground, GlassIconButton, GlassSurface, GlassTextField, SecondaryButton } from '@/components/glass';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { useAlbumStore } from '@/hooks/useCollection';
import { confirmAlert } from '@/utils/alert';

function goBack() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/correction');
  }
}

export default function CardDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DetailContent key={id} id={id} />;
}

function DetailContent({ id }: { id: string }) {
  const transition = useImageTransition();
  const insets = useSafeAreaInsets();
  const { store, collection } = useAlbumStore();
  const exchangeData = collection.find(item => item.id === id);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [draft, setDraft] = useState<string>();
  const [status, setStatus] = useState<'pending' | 'saving' | 'saved' | 'failed'>();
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

  const openMemo = () => {
    if (!status && store.drafts.has(id)) setStatus('failed');
    setModalVisible(true);
  };

  const closeMemo = () => {
    if (timer.current) saveMemo(memo);
    setModalVisible(false);
  };

  const handleDeleteExchange = () => {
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
          Alert.alert('削除できませんでした。通信を確認して再試行してください。');
        } finally {
          deleteInProgress.current = false;
          setDeleting(false);
        }
      },
    });
  };

  const statusText = {
    pending: '保存待ち…',
    saving: '保存中…',
    saved: '保存済み',
    failed: 'メモを保存できませんでした。通信を確認して再試行してください。',
  };

  const date = exchangeData && new Date(exchangeData.created_at);
  const exchangeDate = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('ja-JP') : '交換日不明';

  const links = Array.isArray(exchangeData?.card.links) ? exchangeData.card.links : [];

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
        {!exchangeData ? (
          <View style={styles.hero}>
            <CollectionState loading={loading} message={error ?? (loading ? '名刺を読み込み中…' : '名刺が見つかりません')} onRetry={error ? () => setAttempt(value => value + 1) : undefined} />
          </View>
        ) : (
          <>
            <View style={styles.hero}>
              <CollectionCardImage card={exchangeData.card} transition={transition} />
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
                  disabled={deleting}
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
                        Linking.openURL(link.url).catch(() => Alert.alert('リンクを開けませんでした。リンク先を確認してください。'));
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
                <Text style={styles.body}>{memo || 'メモはありません'}</Text>
                {!!status && !modalVisible && (
                  <Text accessibilityLiveRegion="polite" style={styles.body}>{statusText[status]}</Text>
                )}
              </View>
              <SecondaryButton label="コレクションから削除" disabled={status === 'pending' || status === 'saving'} loading={deleting} onPress={handleDeleteExchange} />
            </GlassSurface>
          </>
        )}
      </ScrollView>
      <Modal visible={modalVisible} transparent animationType="none" onRequestClose={closeMemo}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <GlassSurface style={styles.editor} accessibilityViewIsModal>
            <GlassTextField
              label="メモ"
              placeholder="メモを入力"
              value={memo}
              onChangeText={changeMemo}
              multiline
              style={styles.input}
            />
            {!!status && <Text accessibilityLiveRegion="polite" style={styles.body}>{statusText[status]}</Text>}
            {status === 'failed' && <SecondaryButton label="再試行" onPress={() => saveMemo(memo)} />}
            <SecondaryButton label="閉じる" onPress={closeMemo} />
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
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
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
