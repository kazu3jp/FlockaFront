import { CardFormHeader, FormPrimaryButton } from '@/components/card/CardFormScreen';
import { AppText, Chip, GlassBackground, MeishiCard, Sheet } from '@/components/glass';
import { SCREEN_GUTTER, spacing } from '@/constants/theme';
import { apiClient, type CardLink } from '@/utils/api';
import { getErrorMessage } from '@/utils/errors';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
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
            <AppText variant="display" numberOfLines={2}>{name}</AppText>
            {!!bio && <AppText variant="body" tone="secondary">{bio}</AppText>}
          </View>
          {links.length > 0 && (
            <View style={styles.links}>
              {links.map((link, index) => <Chip key={index} icon="link" label={link.title} />)}
            </View>
          )}
        </ScrollView>
        <FormPrimaryButton style={styles.cta} label="作成する" loading={creating} disabled={!imageUri || !name?.trim()} onPress={createCard} />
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
  cta: { marginTop: 'auto' },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
