import { ExchangeCard } from '@/components/exchange/ExchangeCard';
import {
  AppText, CardBackdrop, Chip, GlassBackground, GlassSurface, GlassTextField, Icon, MeishiCard, PrimaryButton,
  ScreenHeader, SecondaryButton, Sheet,
} from '@/components/glass';
import { KeyboardAvoidingArea, type KeyboardAvoidingAreaHandle } from '@/components/layout/KeyboardAvoidingArea';
import { ExchangeReceived } from '@/components/QRExchangeLogPreview';
import { colors, radii, SCREEN_GUTTER, spacing } from '@/constants/theme';
import { useMyCards } from '@/hooks/useMyCards';
import { confirmAlert } from '@/utils/alert';
import { apiClient, type Card, type QRTokenInfo } from '@/utils/api';
import { getErrorMessage } from '@/utils/errors';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/glass/Pressable';
import { SafeAreaView } from 'react-native-safe-area-context';

function closePreview() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/home');
  }
}

const openLink = (url: string) => {
  Linking.openURL(url).catch((err) => {
    console.error('Failed to open URL:', err);
  });
};

const imageOf = (card?: Card) => card ? apiClient.resolveCardImageUrl(card.image_url, card.image_key) : undefined;

export default function CardPreview() {
  const { qrData, selectedCardId, selectedCardName } = useLocalSearchParams<{
    qrData: string;
    selectedCardId: string;
    selectedCardName?: string;
  }>();
  const [cardData, setCardData] = useState<QRTokenInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [memo, setMemo] = useState('');
  const [isExchanging, setIsExchanging] = useState(false);
  const [received, setReceived] = useState<Card | null>(null);
  const exchangePending = useRef(false);
  const scrollRef = useRef<ScrollView>(null);

  const keyboardArea = useRef<KeyboardAvoidingAreaHandle>(null);

  // Android（pan）: 画面の下の方のメモ欄に入ると、キーボードに隠れないよう画面ごと上にずれ、
  // KeyboardAvoidingArea で下を空けるのと二重になる。入った時点でキーボードの分を先に空け、
  // メモ欄までスクロールしておく（メモ欄と「交換する」が両方見え、画面はずれない）
  const prepareMemo = () => {
    if (Platform.OS !== 'android') return;
    keyboardArea.current?.reserve();
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: false }));
  };
  // 渡す名刺（読み取った時の名刺から、この画面で変えられる）
  const { cards: myCards } = useMyCards();
  const [giveCardId, setGiveCardId] = useState(selectedCardId);
  const [picking, setPicking] = useState(false);
  const giveCard = myCards.find(({ id }) => id === giveCardId);
  const giveCardName = giveCard?.card_name ?? selectedCardName ?? '';

  useEffect(() => {
    if (!qrData) {
      setIsLoading(false);
      Alert.alert('エラー', 'QRコードデータが見つかりません。', [{ text: 'OK', onPress: closePreview }]);
      return;
    }

    let current = true;
    setIsLoading(true);
    apiClient.getQRTokenInfo(qrData).then((data) => {
      if (current) setCardData(data);
    }).catch((error: unknown) => {
      if (!current) return;
      setCardData(null);
      const message = getErrorMessage(error, '不明なエラー');
      Alert.alert('名刺情報取得エラー', `名刺情報の取得に失敗しました。\n詳細: ${message}\n\nQRコードの有効期限が切れている可能性があります。`, [{ text: 'OK', onPress: closePreview }]);
    }).finally(() => {
      if (current) setIsLoading(false);
    });
    return () => { current = false; };
  }, [qrData]);

  const handleExchange = async () => {
    if (exchangePending.current || received) return;
    if (!giveCardId || !qrData || !cardData) {
      Alert.alert('エラー', '交換に必要な情報が不足しています。');
      return;
    }

    exchangePending.current = true;
    setIsExchanging(true);
    try {
      await apiClient.exchangeWithQRCode(
        qrData,
        giveCardId,
        memo.trim() || `QRコード交換 (${new Date().toLocaleDateString()})`
      );
      // 交換結果は簡易データなので、確認済みの名刺情報を引き継ぐ。
      setReceived(cardData.card);
    } catch (error) {
      const message = getErrorMessage(error, '不明なエラー');
      Alert.alert('交換エラー', `名刺の交換に失敗しました。\n詳細: ${message}\n\n再度お試しください。`);
    } finally {
      exchangePending.current = false;
      setIsExchanging(false);
    }
  };

  const handleCancel = () => {
    if (isExchanging || received) return;
    confirmAlert({
      title: '交換をキャンセル',
      message: '名刺の交換をキャンセルしますか？',
      cancelText: '続ける',
      confirmText: 'キャンセル',
      onConfirm: closePreview,
    });
  };

  const card = cardData?.card;

  return (
    <GlassBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <CardBackdrop uri={imageOf(cardData?.card)} />
      <SafeAreaView style={styles.root}>
        <ScreenHeader onBack={handleCancel} backIcon="close" backLabel="交換をやめる" style={styles.header} />
        {/* メモを入力中も「交換する」をキーボードの上に出す */}
        <KeyboardAvoidingArea ref={keyboardArea} style={styles.root}>
          {isLoading ? (
            <View style={styles.loading}>
              <MeishiCard width="fill" accessibilityLabel="名刺を読み込み中" />
              <ActivityIndicator color={colors.text} />
            </View>
          ) : card ? (
            <>
              <ScrollView ref={scrollRef} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <ExchangeCard card={card} width="fill" />

                <View style={styles.profile}>
                  <AppText variant="display">{card.card_name}</AppText>
                  {!!card.bio && <AppText variant="body" tone="secondary">{card.bio}</AppText>}
                  {!!card.links?.length && (
                    <View style={styles.links}>
                      {card.links.map((link, index) => (
                        <Chip key={`${link.url}-${index}`} icon="link" label={link.title || link.url} onPress={() => openLink(link.url)} />
                      ))}
                    </View>
                  )}
                </View>

                {!!giveCardName && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${giveCardName} の名刺を渡す（変える）`}
                    disabled={myCards.length < 2 || isExchanging || !!received}
                    onPress={() => setPicking(true)}
                    style={({ pressed }) => pressed && styles.pressed}>
                    <GlassSurface radius={radii.field} tone="soft" style={styles.giveRow}>
                      <MeishiCard uri={imageOf(giveCard)} size="sm" width={40} shadow={false} accessibilityLabel="" />
                      <AppText variant="body" numberOfLines={1} style={styles.giveText}>
                        <AppText variant="bodyBold">{giveCardName}</AppText> の名刺を渡す
                      </AppText>
                      {myCards.length > 1 && <AppText variant="captionBold" tone="secondary">変える</AppText>}
                    </GlassSurface>
                  </Pressable>
                )}

                <GlassTextField
                  onFocus={prepareMemo}
                  label="メモ"
                  placeholder="どこで、どんな話をした？"
                  value={memo}
                  onChangeText={setMemo}
                  multiline
                  maxLength={80}
                  style={styles.memo}
                />
              </ScrollView>
              <View style={styles.footer}>
                <PrimaryButton label="交換する" loading={isExchanging} disabled={!!received} onPress={handleExchange} />
              </View>

              <Sheet visible={picking} onClose={() => setPicking(false)}>
                <AppText variant="title">渡す名刺</AppText>
                <View style={styles.pickList}>
                  {myCards.map((mine) => {
                    const selected = mine.id === giveCardId;
                    return (
                      <Pressable
                        key={mine.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={mine.card_name}
                        onPress={() => { setGiveCardId(mine.id); setPicking(false); }}
                        style={({ pressed }) => [styles.pickRow, pressed && styles.pressed]}>
                        <MeishiCard uri={imageOf(mine)} size="sm" shadow={false} accessibilityLabel="" />
                        <AppText variant={selected ? 'bodyBold' : 'body'} numberOfLines={1} style={styles.giveText}>{mine.card_name}</AppText>
                        {selected && <Icon name="check" size={20} strokeWidth={2} />}
                      </Pressable>
                    );
                  })}
                </View>
              </Sheet>

              {received && (
                <ExchangeReceived
                  visible
                  card={received}
                  sentCardName={giveCardName}
                  sentCardImageUri={imageOf(giveCard)}
                  onClose={() => router.dismissTo('/(tabs)/home')}
                />
              )}
            </>
          ) : (
            <View style={styles.failed}>
              <MeishiCard width="fill" accessibilityLabel="" />
              <AppText variant="body" tone="secondary" style={styles.center}>名刺を読み込めませんでした</AppText>
              <SecondaryButton label="戻る" onPress={closePreview} />
            </View>
          )}
        </KeyboardAvoidingArea>
      </SafeAreaView>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { marginTop: spacing.xs },
  loading: { padding: SCREEN_GUTTER, gap: spacing.md },
  content: { paddingHorizontal: SCREEN_GUTTER, paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.md },
  profile: { gap: spacing.xs },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  giveRow: { height: 64, paddingHorizontal: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: 12 },
  giveText: { flex: 1 },
  memo: { minHeight: 96, textAlignVertical: 'top', paddingTop: 14, paddingBottom: 14 },
  footer: { paddingHorizontal: SCREEN_GUTTER, paddingTop: spacing.xs, paddingBottom: spacing.sm },
  pickList: { gap: spacing.xxs },
  pickRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pressed: { opacity: 0.6 },
  failed: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SCREEN_GUTTER, gap: spacing.md },
  center: { textAlign: 'center' },
});
