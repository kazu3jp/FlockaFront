import { CardFormHeader, useBlockBack } from '@/components/card/CardFormScreen';
import { AppText, Chip, GlassBackground, MeishiCard, PrimaryButton, Sheet } from '@/components/glass';
import { SCREEN_GUTTER, spacing } from '@/constants/theme';
import { apiClient, type CardLink } from '@/utils/api';
import { useCardDraft } from '@/components/card/useCardDraft';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

function readLinks(value?: string): CardLink[] {
  try {
    const links: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(links) ? links.filter((link) =>
      link && typeof link.title === 'string' && typeof link.url === 'string') : [];
  } catch {
    return [];
  }
}

/** 作成の最後の確認（モック CreateReview.dc.html）。上に名刺を大きく、下からのシートに名前・ひとこと・リンク */
export default function CardReview() {
  const { imageUri, name, bio, links: linkParam } = useLocalSearchParams<{
    imageUri?: string;
    name?: string;
    bio?: string;
    links?: string;
  }>();
  const { ready, clear } = useCardDraft();
  const submitting = useRef(false);
  // 再試行では、送れた写真を送り直さず、同じ冪等キーで名刺を作る（二重に作らない）
  const uploaded = useRef<string | null>(null);
  const attemptKey = useRef<string | null>(null);
  const [phase, setPhase] = useState<'upload' | 'save' | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const creating = phase !== null;
  const links = readLinks(linkParam);
  useBlockBack(creating);

  const createCard = async () => {
    if (submitting.current || !ready || !imageUri || !name?.trim()) return;
    submitting.current = true;
    setError('');
    setUploadProgress(null);
    setPhase(uploaded.current ? 'save' : 'upload');
    try {
      attemptKey.current ??= randomUUID();
      uploaded.current ??= (await apiClient.uploadImage(imageUri, setUploadProgress)).imageKey;
      setPhase('save');
      const card = await apiClient.createCard(
        { card_name: name.trim(), bio: bio?.trim() || '', image_key: uploaded.current, links },
        attemptKey.current,
      );
      try {
        await clear();
      } catch {
        Alert.alert('名刺は作成されましたが、端末の下書きを消去できませんでした。');
      }
      if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      // 作った名刺を選んだ状態で、交換の「見せる」を開く
      router.dismissTo({ pathname: '/(tabs)/home', params: { createdCardId: card.id } });
    } catch {
      setError(uploaded.current ? '名刺を保存できませんでした。通信を確認して再試行してください。'
        : '写真を送信できませんでした。通信を確認して再試行してください。');
      setPhase(null);
      submitting.current = false;
    }
  };

  const progressText = phase === 'upload'
    ? `1/2 写真を送信中…${uploadProgress === null ? '' : ` ${uploadProgress}%`}`
    : phase === 'save' ? '2/2 名刺を保存中…' : error;

  return (
    <GlassBackground variant="create">
      <Stack.Screen options={{ headerShown: false, gestureEnabled: !creating }} />
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.fill}>
        <CardFormHeader step={3} busy={creating} floating />
        <View style={styles.stage}>
          <MeishiCard uri={imageUri} width="fill" accessibilityLabel="作る名刺" priority="high" />
        </View>
      </SafeAreaView>
      <Sheet style={styles.sheet}>
        <ScrollView style={styles.info} contentContainerStyle={styles.infoContent} bounces={false}>
          <View style={styles.heading}>
            <AppText variant="hero" numberOfLines={2}>{name}</AppText>
            {!!bio && <AppText variant="body" tone="secondary">{bio}</AppText>}
          </View>
          {links.length > 0 && (
            <View style={styles.links}>
              {links.map((link, index) => <Chip key={index} icon="link" label={link.title} />)}
            </View>
          )}
        </ScrollView>
        <View style={styles.cta}>
          {!!progressText && (
            <AppText variant="caption" tone={error && !phase ? 'danger' : 'muted'} accessibilityLiveRegion="polite" style={styles.progress}>
              {progressText}
            </AppText>
          )}
          <PrimaryButton label={error ? '再試行' : '作成する'} loading={creating} disabled={!ready || !imageUri || !name?.trim()} onPress={createCard} />
        </View>
      </Sheet>
    </GlassBackground>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  stage: { flex: 1, justifyContent: 'center', paddingHorizontal: SCREEN_GUTTER, paddingBottom: spacing.lg },
  sheet: { minHeight: 320, maxHeight: '55%' },
  info: { flexGrow: 0 },
  infoContent: { gap: spacing.md },
  heading: { gap: 6 },
  cta: { marginTop: 'auto', gap: spacing.xs },
  progress: { textAlign: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
