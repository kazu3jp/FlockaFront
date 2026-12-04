import { pushInputBasicInfo } from '@/components/card/cardUploadFlow';
import { pickCardImage } from '@/components/card/pickCardImage';
import { CardFormScreen } from '@/components/card/CardFormScreen';
import { CardPhoto } from '@/components/card/CardPhoto';
import { GlassSurface, PrimaryButton, SecondaryButton } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { useCardDraft } from '@/components/card/useCardDraft';
import { useRef, useState } from "react";
import { Alert, Text, View } from "react-native";

export default function CardUpload() {
  const { draft: { imageUri: image, name, bio }, ready, update } = useCardDraft();
  const picking = useRef(false);
  const [busy, setBusy] = useState(false);

  const pickImage = async (camera = false) => {
    if (picking.current || !ready) return;
    picking.current = true;
    setBusy(true);
    try {
      const picked = await pickCardImage(camera);
      if (picked) await update({}, picked);
    } catch {
      Alert.alert('写真を開けませんでした。もう一度お試しください。');
    } finally {
      picking.current = false;
      setBusy(false);
    }
  };

  const handleNext = () => {
    if (!image) {
      Alert.alert("画像が選択されていません", "アップロードする画像を選択してください。");
      return;
    }
    pushInputBasicInfo({ imageUri: image });
  };

  return (
    <CardFormScreen
      title="写真"
      step={0}
      busy={busy}
      footer={<PrimaryButton label="次へ" disabled={!image || busy || !ready} onPress={handleNext} />}>
      <GlassSurface style={{ padding: 16, gap: 16, minHeight: 310, justifyContent: 'center' }}>
        <CardPhoto uri={image} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <SecondaryButton style={{ flex: 1 }} disabled={!ready || busy} label="ライブラリ" onPress={() => pickImage()} />
          <SecondaryButton style={{ flex: 1 }} disabled={!ready || busy} label="カメラ" onPress={() => pickImage(true)} />
        </View>
      </GlassSurface>
      <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular, textAlign: 'center' }}>
        {!ready ? '下書きを読み込み中…' : busy ? '写真を準備中…' : !image ? '写真を選ぶと次へ進めます' : name.trim() || bio.trim() ? '下書きの続きから作成できます' : '名刺サイズ（91×55mm）に調整されます'}
      </Text>
    </CardFormScreen>
  );
}
