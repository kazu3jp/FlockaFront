import { CardFormScreen } from '@/components/card/CardFormScreen';
import { CardPhoto } from '@/components/card/CardPhoto';
import { createEmptyLink, hasUrlBody, isCompleteLink, removeLinkAt, updateLinkAt, withUrlScheme } from '@/components/card/cardLinks';
import { pickCardImage } from '@/components/card/pickCardImage';
import { GlassIconButton, GlassSurface, GlassTextField, PrimaryButton, SecondaryButton } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { alertAndGoBack, confirmAlert } from '@/utils/alert';
import { apiClient, type Card, type CardLink } from '@/utils/api';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View, type TextInput } from 'react-native';

export default function EditCard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<Card | null>(null);
  const [cardName, setCardName] = useState('');
  const [bio, setBio] = useState('');
  const [links, setLinks] = useState<CardLink[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const operation = useRef(false);
  const bioInput = useRef<TextInput>(null);
  const [uploading, setUploading] = useState(false);
  const invalidLink = links.some((link) => link.url.trim() && !hasUrlBody(withUrlScheme(link.url)));
  const finish = () => {
    if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.back();
  };

  // カードデータを取得
  useEffect(() => {
    const fetchCardData = async () => {
      if (!id) {
        alertAndGoBack('エラー', 'カードIDが指定されていません。');
        return;
      }

      try {
        setLoading(true);
        const cards = await apiClient.getMyCards();
        const targetCard = cards.find((c) => c.id === id);

        if (!targetCard) {
          alertAndGoBack('エラー', '指定されたカードが見つかりません。');
          return;
        }

        setCard(targetCard);
        setCardName(targetCard.card_name || '');
        setBio(targetCard.bio || '');
        setLinks(Array.isArray(targetCard.links) ? targetCard.links : []);
        setSelectedImage(null);
      } catch (error) {
        console.error('Failed to fetch card:', error);
        alertAndGoBack('エラー', 'カード情報の取得に失敗しました。');
      } finally {
        setLoading(false);
      }
    };

    fetchCardData();
  }, [id]);

  const pickImage = async () => {
    try {
      const uri = await pickCardImage();
      if (uri) setSelectedImage(uri);
    } catch {
      Alert.alert('写真を開けませんでした');
    }
  };

  // カード更新
  const handleUpdateCard = async () => {
    if (operation.current || invalidLink) return;
    if (!card || !cardName.trim()) {
      Alert.alert('エラー', 'カード名は必須です。');
      return;
    }

    operation.current = true;
    try {
      setUpdating(true);

      // 画像をアップロード（新しい画像が選択された場合）
      let imageKey = card.image_key;
      if (selectedImage) {
        setUploading(true);
        const uploadResult = await apiClient.uploadImage(selectedImage);
        imageKey = uploadResult.imageKey;
        setUploading(false);
      }

      // カード情報を更新
      await apiClient.updateCard(card.id, {
        card_name: cardName,
        bio,
        image_key: imageKey,
        links: links.filter(isCompleteLink).map((link) => ({ title: link.title.trim(), url: withUrlScheme(link.url) })),
      });

      finish();
    } catch (error) {
      console.error('Failed to update card:', error);
      Alert.alert('名刺を保存できませんでした。通信を確認して、もう一度保存してください。');
    } finally {
      operation.current = false;
      setUploading(false);
      setUpdating(false);
    }
  };

  // カード削除
  const handleDeleteCard = () => {
    if (!card || operation.current) return;
    confirmAlert({
      title: 'カード削除',
      message: 'このカードを削除しますか？この操作は取り消せません。',
      confirmText: '削除',
      onConfirm: async () => {
        if (operation.current) return;
        operation.current = true;
        try {
          setDeleting(true);
          await apiClient.deleteCard(card.id);
          finish();
        } catch (error) {
          console.error('Failed to delete card:', error);
          Alert.alert('名刺を削除できませんでした。通信を確認して、もう一度お試しください。');
        } finally {
          operation.current = false;
          setDeleting(false);
        }
      },
    });
  };

  const busy = updating || deleting;
  const imageUri = selectedImage ?? (card?.image_key ? apiClient.getCardImageUrl(card.image_key) : null);

  if (loading || !card) {
    return (
      <CardFormScreen title="名刺を編集">
        {loading ? <ActivityIndicator color={colors.text} /> : <Text>名刺を読み込めませんでした</Text>}
      </CardFormScreen>
    );
  }

  return (
    <CardFormScreen
      title="名刺を編集"
      busy={busy}
      footer={
        <View style={{ gap: 12 }}>
          <PrimaryButton label={uploading ? "写真を送信中…" : updating ? "名刺を保存中…" : "保存する"} loading={updating} disabled={deleting || !cardName.trim() || invalidLink} onPress={handleUpdateCard} />
          <SecondaryButton label="名刺を削除" loading={deleting} disabled={updating} onPress={handleDeleteCard} />
        </View>
      }>
      <CardPhoto uri={imageUri} />
      <SecondaryButton label="画像を変更" disabled={busy} onPress={pickImage} />
      <GlassTextField label="名前（必須）" value={cardName} onChangeText={setCardName} maxLength={50} editable={!busy}
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => bioInput.current?.focus()} />
      <GlassTextField
        label={`ひとこと（${bio.length}/200）`}
        {...{ ref: bioInput }}
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={200}
        editable={!busy}
        textAlignVertical="top"
        style={{ minHeight: 104, paddingTop: 12 }}
      />
      <Text accessibilityRole="header" style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 20 }}>リンク</Text>
      {links.map((link, index) => (
        <GlassSurface key={index} style={{ gap: 12, padding: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, fontFamily: fonts.bold }}>リンク {index + 1}</Text>
            <GlassIconButton
              accessibilityLabel={`リンク ${index + 1} を外す`}
              icon={<Ionicons name="close" size={18} color={colors.text} />}
              disabled={busy}
              onPress={() => setLinks((previous) => removeLinkAt(previous, index))}
            />
          </View>
          <GlassTextField
            label="リンク名"
            value={link.title}
            editable={!busy}
            onChangeText={(value) => setLinks((previous) => updateLinkAt(previous, index, 'title', value))}
          />
          <GlassTextField
            label="URL"
            value={link.url}
            editable={!busy}
            keyboardType="url"
            autoCapitalize="none"
            onChangeText={(value) => setLinks((previous) => updateLinkAt(previous, index, 'url', value))}
            onBlur={() => {
              const url = withUrlScheme(link.url);
              if (hasUrlBody(url)) setLinks((previous) => updateLinkAt(previous, index, 'url', url));
            }}
          />
          {!!link.url.trim() && !hasUrlBody(withUrlScheme(link.url)) && (
            <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>有効なURLを入力してください</Text>
          )}
        </GlassSurface>
      ))}
      <SecondaryButton
        label="＋ リンクを追加"
        disabled={busy}
        onPress={() => setLinks((previous) => [...previous, createEmptyLink()])}
      />
    </CardFormScreen>
  );
}
