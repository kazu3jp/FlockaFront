import { Dimensions, Modal, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExchangeCard } from '@/components/exchange/ExchangeCard';
import { AppText, CardBackdrop, GlassBackground, GlassSurface, Icon, MeishiCard, PrimaryButton } from '@/components/glass';
import { radii, SCREEN_GUTTER, spacing } from '@/constants/theme';
import { apiClient, type Card, type QRExchangeLog } from '@/utils/api';

type ReceivedProps = {
  visible: boolean;
  onClose: () => void;
  card: Card;
  /** 届いた先（自分の名刺）の名前と画像 */
  sentCardName?: string;
  sentCardImageUri?: string;
};

/** 名刺が届いたときの画面（モック Received.dc.html）。 */
export function ExchangeReceived({ visible, onClose, card, sentCardName, sentCardImageUri }: ReceivedProps) {
  const { width } = useWindowDimensions();
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {/* Android でタブの画面から出すと、モーダルの中身がナビゲーションバーの分だけ短くなることがあるので、画面の高さに合わせる */}
      <GlassBackground style={Platform.OS === 'android' && { minHeight: Dimensions.get('screen').height }}>
        <CardBackdrop uri={apiClient.resolveCardImageUrl(card.image_url, card.image_key)} />
        <SafeAreaView style={styles.root}>
          <View style={styles.body}>
            <GlassSurface radius={radii.pill} style={styles.check}>
              <Icon name="check" size={28} strokeWidth={2} />
            </GlassSurface>
            <View style={styles.heading}>
              <AppText variant="title">名刺が届きました</AppText>
              {!!sentCardName && (
                <View style={styles.sentTo}>
                  <MeishiCard uri={sentCardImageUri} size="xs" accessibilityLabel="" />
                  <AppText variant="caption">
                    <AppText variant="captionBold">{sentCardName}</AppText> の名刺に
                  </AppText>
                </View>
              )}
            </View>
            <ExchangeCard card={card} width={Math.min(326, width - spacing.lg * 2)} style={styles.card} />
          </View>
          <PrimaryButton label="閉じる" onPress={onClose} />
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
  return <ExchangeReceived visible={visible} onClose={onClose} card={card} sentCardName={qrCard?.name} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: SCREEN_GUTTER, paddingBottom: spacing.md },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  check: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  heading: { alignItems: 'center', gap: spacing.xs },
  sentTo: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  // 届いた感じを出すため、少し傾けて置く（モック: -4°）
  card: { transform: [{ rotate: '-4deg' }] },
});
