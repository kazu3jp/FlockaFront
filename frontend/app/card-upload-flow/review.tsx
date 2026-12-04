import { CardFormScreen } from '@/components/card/CardFormScreen';
import { CardPhoto } from '@/components/card/CardPhoto';
import { GlassSurface, PrimaryButton } from '@/components/glass';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { apiClient, type CardLink } from '@/utils/api';
import { useCardDraft } from '@/components/card/useCardDraft';
import * as Haptics from 'expo-haptics';
import { randomUUID } from 'expo-crypto';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, Platform, Text, View } from 'react-native';

function readLinks(value?: string): CardLink[] {
  try {
    const links: unknown = JSON.parse(value ?? '[]');
    return Array.isArray(links) ? links.filter((link) =>
      link && typeof link.title === 'string' && typeof link.url === 'string') : [];
  } catch {
    return [];
  }
}

export default function CardReview() {
  const { imageUri, name, bio, links: linkParam } = useLocalSearchParams<{
    imageUri?: string;
    name?: string;
    bio?: string;
    links?: string;
  }>();
  const { ready, clear } = useCardDraft();
  const submitting = useRef(false);
  const uploaded = useRef<string | null>(null);
  const attemptKey = useRef<string | null>(null);
  const [phase, setPhase] = useState<'upload' | 'save' | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const creating = phase !== null;
  const links = readLinks(linkParam);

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
      router.dismissTo({ pathname: '/(tabs)/home', params: { createdCardId: card.id } });
    } catch {
      setError(uploaded.current ? '名刺を保存できませんでした。通信を確認して再試行してください。'
        : '写真を送信できませんでした。通信を確認して再試行してください。');
      setPhase(null);
      submitting.current = false;
    }
  };

  return (
    <CardFormScreen
      step={3}
      title="確認"
      busy={creating}
      footer={<PrimaryButton label={error ? "再試行" : "作成する"} loading={creating} disabled={!ready || !imageUri || !name?.trim()} onPress={createCard} />}>
      {(phase || error) && <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>
        {phase === 'upload'
          ? `1/2 写真を送信中…${uploadProgress === null ? '' : ` ${uploadProgress}%`}`
          : phase === 'save' ? '2/2 名刺を保存中…' : error}
      </Text>}
      <CardPhoto uri={imageUri} />
      <GlassSurface radius={radii.sheet} style={{ padding: spacing.md, gap: spacing.sm }}>
        <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 36 }}>{name}</Text>
        {!!bio && <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular, fontSize: 16 }}>{bio}</Text>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {links.map((link, index) => (
            <GlassSurface key={index} radius={radii.pill} style={{ flexDirection: 'row', alignItems: 'center', padding: 8, gap: 6, maxWidth: '100%' }}>
              <Ionicons name="link-outline" size={16} color={colors.text} />
              <Text numberOfLines={1} style={{ flexShrink: 1, color: colors.text, fontFamily: fonts.bold }}>{link.title}</Text>
            </GlassSurface>
          ))}
        </View>
      </GlassSurface>
    </CardFormScreen>
  );
}
