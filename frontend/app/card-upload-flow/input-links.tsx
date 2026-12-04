import { CardFormScreen } from '@/components/card/CardFormScreen';
import { hasUrlBody, MAX_CARD_LINKS, normalizeLinkInput, removeLinkAt, withUrlScheme } from '@/components/card/cardLinks';
import { useInputLinksParams } from '@/components/card/cardUploadFlow';
import { GlassIconButton, GlassSurface, GlassTextField, PrimaryButton, SecondaryButton } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import type { CardLink } from '@/utils/api';

export default function InputLinks() {
  const { imageUri, name, bio } = useInputLinksParams();
  const [links, setLinks] = useState<CardLink[]>([]);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const isFull = links.length >= MAX_CARD_LINKS;
  const hasDraft = Boolean(title.trim() || url.trim());
  const canAdd = Boolean(title.trim() && url.trim());

  const readLink = () => {
    const finalUrl = withUrlScheme(url.trim());
    if (!canAdd || !hasUrlBody(finalUrl)) {
      Alert.alert('リンクを確認してください', 'リンク名と有効なURLを入力してください。');
      return null;
    }
    return { title: title.trim(), url: finalUrl };
  };

  const addLink = () => {
    const link = readLink();
    if (!link || isFull) return;
    setLinks([...links, link]);
    setTitle('');
    setUrl('');
  };

  const review = () => {
    const pending = hasDraft && !isFull ? readLink() : null;
    if (hasDraft && !isFull && !pending) return;
    router.push({
      pathname: '/card-upload-flow/review',
      params: { imageUri, name, bio, links: JSON.stringify(pending ? [...links, pending] : links) },
    });
  };

  return (
    <CardFormScreen
      title="リンク"
      step={2}
      footer={<PrimaryButton label="確認へ" disabled={!imageUri || !name?.trim()} onPress={review} />}>
      <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>
        任意・最大{MAX_CARD_LINKS}件（{links.length}/{MAX_CARD_LINKS}）
      </Text>
      {links.map((link, index) => (
        <GlassSurface key={index} style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontFamily: fonts.bold }}>{link.title}</Text>
            <Text numberOfLines={1} style={{ color: colors.secondaryText, fontFamily: fonts.regular }}>{link.url}</Text>
          </View>
          <GlassIconButton
            accessibilityLabel={`${link.title}を外す`}
            icon={<Ionicons name="close" size={18} color={colors.text} />}
            onPress={() => setLinks(removeLinkAt(links, index))}
          />
        </GlassSurface>
      ))}
      {!isFull && (
        <View style={{ gap: 16 }}>
          <GlassTextField label="リンク名" value={title} onChangeText={setTitle} placeholder="Instagram" />
          <GlassTextField
            label="URL"
            value={url}
            onChangeText={(text) => setUrl(normalizeLinkInput(text))}
            placeholder="https://"
            keyboardType="url"
            autoCapitalize="none"
          />
          <SecondaryButton label="＋ リンクを追加" disabled={!canAdd} onPress={addLink} />
        </View>
      )}
    </CardFormScreen>
  );
}
