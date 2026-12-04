import { CardFormScreen } from '@/components/card/CardFormScreen';
import { hasUrlBody, MAX_CARD_LINKS, normalizeLinkInput, removeLinkAt, withUrlScheme } from '@/components/card/cardLinks';
import { useInputLinksParams } from '@/components/card/cardUploadFlow';
import { GlassIconButton, GlassSurface, GlassTextField, PrimaryButton, SecondaryButton } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCardDraft } from '@/components/card/useCardDraft';
import { useRef } from 'react';
import { Text, View, type TextInput } from 'react-native';

export default function InputLinks() {
  const { imageUri, name, bio } = useInputLinksParams();
  const { draft: { links, title, url }, ready, update } = useCardDraft();
  const urlInput = useRef<TextInput>(null);
  const isFull = links.length >= MAX_CARD_LINKS;
  const hasDraft = Boolean(title.trim() || url.trim());
  const validUrl = hasUrlBody(withUrlScheme(url));
  const canAdd = Boolean(title.trim() && validUrl);
  const error = url.trim() && !validUrl ? '有効なURLを入力してください' : hasDraft && !title.trim()
    ? 'リンク名を入力してください' : hasDraft && !url.trim() ? 'URLを入力してください' : '';

  const readLink = () => {
    const finalUrl = withUrlScheme(url.trim());
    if (!canAdd) return null;
    return { title: title.trim(), url: finalUrl };
  };

  const addLink = () => {
    const link = readLink();
    if (!link || isFull) return;
    void update({ links: [...links, link], title: '', url: '' });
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
      footer={<PrimaryButton label="確認へ" disabled={!ready || !imageUri || !name?.trim() || Boolean(error)} onPress={review} />}>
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
            onPress={() => update({ links: removeLinkAt(links, index) })}
          />
        </GlassSurface>
      ))}
      {!isFull && (
        <View style={{ gap: 16 }}>
          <GlassTextField label="リンク名" value={title} editable={ready} onChangeText={(title) => void update({ title })} placeholder="Instagram"
            returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => urlInput.current?.focus()} />
          <GlassTextField
            label="URL"
            value={url}
            {...{ ref: urlInput }}
            editable={ready}
            onChangeText={(text) => void update({ url: normalizeLinkInput(text) })}
            onBlur={() => { if (validUrl) void update({ url: withUrlScheme(url) }); }}
            returnKeyType="done"
            placeholder="https://"
            keyboardType="url"
            autoCapitalize="none"
          />
          {!!error && <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>{error}</Text>}
          <SecondaryButton label="＋ リンクを追加" disabled={!ready || !canAdd} onPress={addLink} />
        </View>
      )}
    </CardFormScreen>
  );
}
