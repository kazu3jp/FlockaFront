import { CardLinkList } from '@/components/exchange/CardLinkList';
import { ExchangeCard } from '@/components/exchange/ExchangeCard';
import { PreviewSection } from '@/components/exchange/PreviewSection';
import { GlassBackground, GlassIconButton, GlassSurface, GlassTextField, PrimaryButton, SecondaryButton } from '@/components/glass';
import { LoadingView } from '@/components/layout/LoadingView';
import { ExchangeReceived } from '@/components/QRExchangeLogPreview';
import { colors, fonts } from '@/constants/theme';
import { alertAndGoBack, confirmAlert } from '@/utils/alert';
import { apiClient, type Card, type QRTokenInfo } from '@/utils/api';
import { getErrorMessage } from '@/utils/errors';
import { MaterialIcons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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

  useEffect(() => {
    if (!qrData) {
      alertAndGoBack('エラー', 'QRコードデータが見つかりません。');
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
      alertAndGoBack('名刺情報取得エラー', `名刺情報の取得に失敗しました。\n詳細: ${message}\n\nQRコードの有効期限が切れている可能性があります。`);
    }).finally(() => {
      if (current) setIsLoading(false);
    });
    return () => { current = false; };
  }, [qrData]);

  const handleExchange = async () => {
    if (exchangePending.current || received) return;
    if (!selectedCardId || !qrData || !cardData) {
      Alert.alert('エラー', '交換に必要な情報が不足しています。');
      return;
    }

    exchangePending.current = true;
    setIsExchanging(true);
    try {
      await apiClient.exchangeWithQRCode(
        qrData,
        selectedCardId,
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

  const handleCancel = () => confirmAlert({
    title: '交換をキャンセル',
    message: '名刺の交換をキャンセルしますか？',
    cancelText: '続ける',
    confirmText: 'キャンセル',
    onConfirm: () => router.back(),
  });

  const handleDelete = (cardId: string) => confirmAlert({
    title: '名刺を削除',
    message: 'この名刺をコレクションから削除しますか？',
    confirmText: '削除',
    onConfirm: async () => {
      try {
        await apiClient.deleteCollection(cardId);
        Alert.alert('削除成功', '名刺がコレクションから削除されました。', [
          { text: 'OK', onPress: () => router.dismissTo('/(tabs)/home') },
        ]);
      } catch {
        Alert.alert('削除エラー', '名刺の削除に失敗しました。再度お試しください。');
      }
    },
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
                <GlassTextField label="メモ（任意）" placeholder="どこで、どんな話をした？" value={memo} onChangeText={setMemo} multiline maxLength={80} style={{ minHeight: 80, textAlignVertical: 'top', paddingVertical: 12 }} />
                <Text style={{ color: colors.secondaryText, textAlign: 'right' }}>{memo.length}/80文字</Text>
              </ScrollView>
              <View style={{ paddingHorizontal: 24, paddingBottom: 12, gap: 8 }}>
                <PrimaryButton label="名刺を交換する" loading={isExchanging} disabled={!!received} onPress={handleExchange} />
                <SecondaryButton label="コレクションから削除" disabled={isExchanging || !!received} onPress={() => handleDelete(cardData.cardId)} />
              </View>
              {received && <ExchangeReceived visible card={received} sentCardName={selectedCardName} onClose={() => router.dismissTo('/(tabs)/home')} />}
            </>
          ) : (
            <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
              <Text style={{ color: colors.text, textAlign: 'center' }}>名刺情報の読み込みに失敗しました</Text>
              <SecondaryButton label="戻る" onPress={() => router.back()} />
            </View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GlassBackground>
  );
}
