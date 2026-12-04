import { LinkEditor, PhotoThumb, useLinkEditor } from '@/components/card/CardFormParts';
import { CardFormScreen, FormPrimaryButton } from '@/components/card/CardFormScreen';
import { MAX_CARD_LINKS } from '@/components/card/cardLinks';
import { useInputLinksParams } from '@/components/card/cardUploadFlow';
import { AppText } from '@/components/glass';
import { spacing } from '@/constants/theme';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

export default function InputLinks() {
  const { imageUri, name, bio } = useInputLinksParams();
  const editor = useLinkEditor();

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
      footer={<FormPrimaryButton label="確認へ" disabled={!imageUri || !name?.trim()} onPress={review} />}>
      <View style={styles.section}>
        <AppText variant="caption">
          受け取った人が開けるリンク（任意・{editor.links.length} / {MAX_CARD_LINKS}）
        </AppText>
        <LinkEditor editor={editor} showLabel={false} />
      </View>
    </CardFormScreen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
});
