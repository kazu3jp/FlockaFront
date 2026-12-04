import { CardFormScreen } from '@/components/card/CardFormScreen';
import { CardPhoto } from '@/components/card/CardPhoto';
import { GlassSurface, PrimaryButton } from '@/components/glass';
import { colors, fonts, radii, spacing } from '@/constants/theme';
import { apiClient, type CardLink } from '@/utils/api';
import { getErrorMessage } from '@/utils/errors';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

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
  const [creating, setCreating] = useState(false);
  const links = readLinks(linkParam);

  const createCard = async () => {
    if (creating || !imageUri || !name?.trim()) return;
    setCreating(true);
    try {
      const { imageKey } = await apiClient.uploadImage(imageUri);
      await apiClient.createCard({ card_name: name.trim(), bio: bio?.trim() || '', image_key: imageKey, links });
      router.dismissTo('/(tabs)/my-page');
    } catch (error) {
      Alert.alert('エラー', getErrorMessage(error, '名刺の作成に失敗しました。もう一度お試しください。'));
      setCreating(false);
    }
  };

  return (
    <CardFormScreen
      step={3}
      title="確認"
      busy={creating}
      footer={<PrimaryButton label="作成する" loading={creating} disabled={!imageUri || !name?.trim()} onPress={createCard} />}>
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
