import { FormField, LinkEditor, useLinkEditor } from '@/components/card/CardFormParts';
import { CardFormScreen, FormPrimaryButton } from '@/components/card/CardFormScreen';
import { pickCardImage } from '@/components/card/pickCardImage';
import { AppText, MeishiCard, SecondaryButton, TextButton } from '@/components/glass';
import { colors, spacing } from '@/constants/theme';
import { alertAndGoBack, confirmAlert } from '@/utils/alert';
import { apiClient, type Card } from '@/utils/api';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet } from 'react-native';

const BIO_MAX = 200;

export default function EditCard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<Card | null>(null);
  const [cardName, setCardName] = useState('');
  const [bio, setBio] = useState('');
  const linkEditor = useLinkEditor();
  const { setLinks } = linkEditor;
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
  }, [id, setLinks]);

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
    if (updating || deleting) return;
    if (!card || !cardName.trim()) {
      Alert.alert('エラー', 'カード名は必須です。');
      return;
    }
    // 追加しかけのリンクがあれば、それも含めて保存する（不完全なら知らせて止まる）
    const links = linkEditor.collect();
    if (!links) return;

    try {
      setUpdating(true);

      // 画像をアップロード（新しい画像が選択された場合）
      let imageKey = card.image_key;
      if (selectedImage) {
        const uploadResult = await apiClient.uploadImage(selectedImage);
        imageKey = uploadResult.imageKey;
      }

      // カード情報を更新
      await apiClient.updateCard(card.id, {
        card_name: cardName,
        bio,
        image_key: imageKey,
        links,
      });

      Alert.alert('成功', 'カード情報を更新しました。', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      console.error('Failed to update card:', error);
      Alert.alert('エラー', 'カード情報の更新に失敗しました。');
    } finally {
      setUpdating(false);
    }
  };

  // カード削除
  const handleDeleteCard = () => {
    if (!card || updating || deleting) return;
    confirmAlert({
      title: 'カード削除',
      message: 'このカードを削除しますか？この操作は取り消せません。',
      confirmText: '削除',
      onConfirm: async () => {
        try {
          setDeleting(true);
          await apiClient.deleteCard(card.id);
          Alert.alert('成功', 'カードを削除しました。', [
            { text: 'OK', onPress: () => router.back() }
          ]);
        } catch (error) {
          console.error('Failed to delete card:', error);
          Alert.alert('エラー', 'カードの削除に失敗しました。');
        } finally {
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
        {loading
          ? <ActivityIndicator color={colors.text} style={styles.loading} />
          : <AppText variant="body" tone="secondary">名刺を読み込めませんでした</AppText>}
      </CardFormScreen>
    );
  }

  return (
    <CardFormScreen
      title="名刺を編集"
      busy={busy}
      footer={
        <>
          <FormPrimaryButton label="保存する" loading={updating} disabled={deleting || !cardName.trim()} onPress={handleUpdateCard} />
          <TextButton label="この名刺を削除" tone="danger" loading={deleting} disabled={updating} onPress={handleDeleteCard} />
        </>
      }>
      {/* 名刺を大きく。写真の変更は名刺の上のすりガラスのボタン */}
      <MeishiCard uri={imageUri} width="fill" accessibilityLabel="名刺画像" priority="high">
        <SecondaryButton
          label="写真を変える"
          icon="image"
          disabled={busy}
          onPress={pickImage}
          style={styles.changePhoto}
        />
      </MeishiCard>
      <FormField
        label="名前"
        value={cardName}
        onChangeText={setCardName}
        maxLength={50}
        editable={!busy}
        hint={cardName.trim() ? undefined : '名前を入れると保存できます'}
      />
      <FormField
        label="ひとこと"
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={BIO_MAX}
        editable={!busy}
        count={{ value: bio.length, max: BIO_MAX }}
      />
      <LinkEditor editor={linkEditor} disabled={busy} />
    </CardFormScreen>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: spacing.xl },
  changePhoto: { position: 'absolute', right: spacing.sm, bottom: spacing.sm },
});
