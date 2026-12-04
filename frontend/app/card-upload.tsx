import { pushInputBasicInfo } from '@/components/card/cardUploadFlow';
import { pickCardImage } from '@/components/card/pickCardImage';
import { CardFormScreen } from '@/components/card/CardFormScreen';
import { CardPhoto } from '@/components/card/CardPhoto';
import { GlassSurface, PrimaryButton, SecondaryButton } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { useState } from "react";
import { Alert, Text, View } from "react-native";

export default function CardUpload() {
  const [image, setImage] = useState<string | null>(null);

  const pickImage = async (camera = false) => {
    try {
      const picked = await pickCardImage(camera);
      if (picked) setImage(picked);
    } catch {
      Alert.alert('写真を開けませんでした');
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
      footer={<PrimaryButton label="次へ" disabled={!image} onPress={handleNext} />}>
      <GlassSurface style={{ padding: 16, gap: 16, minHeight: 310, justifyContent: 'center' }}>
        <CardPhoto uri={image} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <SecondaryButton style={{ flex: 1 }} label="ライブラリ" onPress={() => pickImage()} />
          <SecondaryButton style={{ flex: 1 }} label="カメラ" onPress={() => pickImage(true)} />
        </View>
      </GlassSurface>
      <Text style={{ color: colors.secondaryText, fontFamily: fonts.regular, textAlign: 'center' }}>
        名刺サイズ（91×55mm）に調整されます
      </Text>
    </CardFormScreen>
  );
}
