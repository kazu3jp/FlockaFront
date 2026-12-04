import { MaterialIcons } from '@expo/vector-icons';
import { Modal, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CardLinkList } from '@/components/exchange/CardLinkList';
import { ExchangeCard } from '@/components/exchange/ExchangeCard';
import { PreviewSection } from '@/components/exchange/PreviewSection';
import { GlassBackground, GlassSurface, PrimaryButton } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import type { Card, QRExchangeLog } from '@/utils/api';

type ReceivedProps = {
  visible: boolean;
  onClose: () => void;
  card: Card;
  sentCardName?: string;
  memo?: string;
  exchangedAt?: string;
};

export function ExchangeReceived({ visible, onClose, card, sentCardName, memo, exchangedAt }: ReceivedProps) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <GlassBackground>
        <SafeAreaView style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }} showsVerticalScrollIndicator={false}>
            <View style={{ alignItems: 'center', gap: 12, marginVertical: 16 }}>
              <GlassSurface radius={999} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
                <MaterialIcons name="check" size={28} color={colors.text} />
              </GlassSurface>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.text }}>名刺が届きました</Text>
              {sentCardName && <Text style={{ fontFamily: fonts.regular, color: colors.secondaryText }}>{sentCardName} で交換</Text>}
            </View>
            <ExchangeCard card={card} />
            {!!(card.image_url || card.image_key) && (
              <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 18 }}>{card.card_name}</Text>
            )}
            {!!card.bio && <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>{card.bio}</Text>}
            {!!card.links?.length && (
              <PreviewSection title="リンク"><CardLinkList links={card.links} /></PreviewSection>
            )}
            {!!memo && <PreviewSection title="メモ"><Text style={{ color: colors.text }}>{memo}</Text></PreviewSection>}
            {!!exchangedAt && (
              <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>
                {new Date(exchangedAt).toLocaleString('ja-JP')}
              </Text>
            )}
          </ScrollView>
          <View style={{ paddingHorizontal: 24, paddingBottom: 16 }}>
            <PrimaryButton label="閉じる" onPress={onClose} />
          </View>
        </SafeAreaView>
      </GlassBackground>
    </Modal>
  );
}

export default function QRExchangeLogPreview({ visible, onClose, exchangeLog }: {
  visible: boolean;
  onClose: () => void;
  exchangeLog: (Omit<QRExchangeLog, 'scannerCard'> & {
    scannerCard: QRExchangeLog['scannerCard'] & { name?: string };
    qrCard?: { name?: string };
  }) | null;
}) {
  if (!exchangeLog) return null;
  // 交換ログ API の名刺名は name で返る。
  const { scannerCard, scannerUser, qrCard } = exchangeLog;
  const card = { ...scannerCard, card_name: scannerCard.name || scannerCard.card_name || scannerUser.name };
  return (
    <ExchangeReceived visible={visible} onClose={onClose} card={card} sentCardName={qrCard?.name} memo={exchangeLog.memo} exchangedAt={exchangeLog.created_at} />
  );
}
