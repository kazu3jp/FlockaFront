import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import { useAuth } from '@/contexts/AuthContext';
import { hasExpired, parseExchangeQR, rememberExchange, wasExchanged } from '@/components/exchange/exchangeQR';
import { CardLinkList } from '@/components/exchange/CardLinkList';
import { ExchangeCard } from '@/components/exchange/ExchangeCard';
import { PreviewSection } from '@/components/exchange/PreviewSection';
import { GlassBackground, GlassIconButton, GlassSurface, GlassTextField, PrimaryButton, SecondaryButton } from '@/components/glass';
import { LoadingView } from '@/components/layout/LoadingView';
import { ExchangeReceived } from '@/components/QRExchangeLogPreview';
import { colors, fonts } from '@/constants/theme';
import { confirmAlert } from '@/utils/alert';
import { apiClient, type Card, type QRTokenInfo } from '@/utils/api';
import { MaterialIcons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function closePreview() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/home');
  }
}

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
  const attempt = useRef<{ qrData: string; cardId: string; key: string; memo: string } | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [exchangeError, setExchangeError] = useState('');
  const { user } = useAuth();
  const qr = qrData ? parseExchangeQR(qrData) : null;
  const qrInvalid = !qr || hasExpired(qr);

  useEffect(() => {
    if (!qrData || qrInvalid) {
      setCardData(null);
      setIsLoading(false);
      return;
    }

    let current = true;
    setIsLoading(true);
    apiClient.getQRTokenInfo(qrData).then((data) => {
      if (current) setCardData(data);
    }).catch(() => {
      if (current) setCardData(null);
    }).finally(() => {
      if (current) setIsLoading(false);
    });
    return () => { current = false; };
  }, [loadAttempt, qrData, qrInvalid]);

  const handleExchange = async () => {
    if (exchangePending.current || received) return;
    if (!selectedCardId || !qrData || !qr || !cardData || !user) {
      Alert.alert('エラー', '交換に必要な情報が不足しています。');
      return;
    }

    if (hasExpired(qr)) {
      setExchangeError('期限切れです。戻って新しいQRを読み取ってください。');
      return;
    }
    if (wasExchanged(user.id, qr)) {
      setReceived(cardData.card);
      return;
    }
    setExchangeError('');
    exchangePending.current = true;
    setIsExchanging(true);
    try {
      if (attempt.current?.qrData !== qrData || attempt.current.cardId !== selectedCardId) {
        attempt.current = {
          qrData,
          cardId: selectedCardId,
          key: randomUUID(),
          memo: memo.trim() || `QRコード交換 (${new Date().toLocaleDateString()})`,
        };
      }
      await apiClient.exchangeWithQRCode(
        qrData,
        selectedCardId,
        attempt.current.memo,
        undefined,
        undefined,
        undefined,
        attempt.current.key,
      );
      // 交換結果は簡易データなので、確認済みの名刺情報を引き継ぐ。
      rememberExchange(user.id, qr);
      setReceived(cardData.card);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch {
      setExchangeError('交換できませんでした。通信を確認して再試行してください。');
    } finally {
      exchangePending.current = false;
      setIsExchanging(false);
    }
  };

  const handleCancel = () => confirmAlert({
    title: '交換をキャンセル',
    message: '名刺の交換をキャンセルしますか？',
    cancelText: '続ける',
    confirmText: 'キャンセル',
    onConfirm: closePreview,
  });

  return (
    <GlassBackground>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {isLoading ? (
            <LoadingView message="名刺情報を読み込み中…" className="flex-1 items-center justify-center" />
          ) : cardData ? (
            <>
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 16 }}>
                <View style={{ alignItems: 'flex-end' }}>
                  <GlassIconButton accessibilityLabel="閉じる" icon={<MaterialIcons name="close" size={22} color={colors.text} />} disabled={isExchanging || !!received} onPress={handleCancel} />
                </View>
                <ExchangeCard card={cardData.card} />
                <Text accessibilityRole="header" style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 24 }}>{cardData.card.card_name}</Text>
                {!!cardData.card.bio && <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>{cardData.card.bio}</Text>}
                {!!cardData.card.links?.length && (
                  <PreviewSection title="リンク"><CardLinkList links={cardData.card.links} /></PreviewSection>
                )}
                {!!selectedCardName && (
                  <GlassSurface radius={16} style={{ padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <MaterialIcons name="badge" size={24} color={colors.text} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>この名刺で交換</Text>
                      <Text style={{ color: colors.text, fontFamily: fonts.bold }}>{selectedCardName}</Text>
                    </View>
                  </GlassSurface>
                )}
                <GlassTextField label="メモ（任意）" placeholder="どこで、どんな話をした？" value={memo} onChangeText={setMemo} editable={!isExchanging && !exchangeError && !received} multiline maxLength={80} style={{ minHeight: 80, textAlignVertical: 'top', paddingVertical: 12 }} />
                <Text style={{ color: colors.secondaryText, textAlign: 'right' }}>{memo.length}/80文字</Text>
              </ScrollView>
              <View style={{ paddingHorizontal: 24, paddingBottom: 12 }}>
                {!!exchangeError && <Text accessibilityLiveRegion="polite" style={{ color: colors.text, marginBottom: 8 }}>{exchangeError}</Text>}
                <PrimaryButton label={exchangeError ? '再試行する' : 'この相手と名刺を交換する'} loading={isExchanging} disabled={!!received || qrInvalid} onPress={handleExchange} />
              </View>
              {received && <ExchangeReceived visible card={received} sentCardName={selectedCardName} onClose={() => router.dismissTo('/(tabs)/home')} />}
            </>
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
              <Text style={{ color: colors.text, textAlign: 'center' }}>{qrInvalid ? 'QRを使えません。戻って新しいQRを読み取ってください。' : '名刺を読み込めませんでした。通信を確認して再試行してください。'}</Text>
              {!qrInvalid && <PrimaryButton label="再試行する" onPress={() => setLoadAttempt((attempt) => attempt + 1)} />}
              <SecondaryButton label="戻る" onPress={closePreview} />
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GlassBackground>
  );
}
