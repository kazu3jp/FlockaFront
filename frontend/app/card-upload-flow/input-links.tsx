import { LinkEditor, PhotoThumb, useLinkEditor } from '@/components/card/CardFormParts';
import { CardFormScreen } from '@/components/card/CardFormScreen';
import { MAX_CARD_LINKS } from '@/components/card/cardLinks';
import { useInputLinksParams } from '@/components/card/cardUploadFlow';
import { AppText, PrimaryButton } from '@/components/glass';
import { spacing } from '@/constants/theme';
import { useCardDraft } from '@/components/card/useCardDraft';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

export default function InputLinks() {
  const { imageUri, name, bio } = useInputLinksParams();
  // リンクと追加しかけの入力は下書きに残す
  const { draft, ready, update } = useCardDraft();
  const editor = useLinkEditor({ values: draft, update: (patch) => void update(patch) });

  const review = () => {
    // 追加しかけのリンクがあれば、それも含めて確認へ（不完全なら知らせて止まる）
    const links = editor.collect();
    if (!links) return;
    router.push({
      pathname: '/card-upload-flow/review',
      params: { imageUri, name, bio, links: JSON.stringify(links) },
    });
  };

  return (
    <CardFormScreen
      title="リンク"
      step={2}
      thumbnail={<PhotoThumb uri={imageUri} />}
      footer={<PrimaryButton label="確認へ" disabled={!ready || !imageUri || !name?.trim() || Boolean(editor.error)} onPress={review} />}>
      <View style={styles.section}>
        <AppText variant="caption">
          受け取った人が開けるリンク（任意・{editor.links.length} / {MAX_CARD_LINKS}）
        </AppText>
        <LinkEditor editor={editor} showLabel={false} disabled={!ready} />
      </View>
    </CardFormScreen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
