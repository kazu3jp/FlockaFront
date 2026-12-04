import { CardFormScreen, FormPrimaryButton } from '@/components/card/CardFormScreen';
import { pushInputBasicInfo } from '@/components/card/cardUploadFlow';
import { pickCardImage } from '@/components/card/pickCardImage';
import { AppText, Icon, MeishiCard, SecondaryButton } from '@/components/glass';
import { colors, radii, shadows, spacing } from '@/constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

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
      footer={<FormPrimaryButton label="次へ" disabled={!image} onPress={handleNext} />}>
      {/* 写真の枠（モック CreatePhoto.dc.html）。選んだ写真は名刺の形で真ん中に、下にすりガラスのボタン */}
      <View style={styles.frame}>
        <LinearGradient
          colors={[colors.background, colors.mist]}
          start={{ x: 0.4, y: 0 }}
          end={{ x: 0.6, y: 1 }}
          style={styles.backdrop}
        />
        <View style={styles.stage}>
          {image
            ? <MeishiCard uri={image} width="fill" accessibilityLabel="選んだ写真" />
            : (
              <View style={styles.empty}>
                <Icon name="camera" size={40} color={colors.mutedText} strokeWidth={1.4} />
                <AppText variant="caption" tone="muted" style={styles.emptyText}>
                  名刺の形（91:55）に{'\n'}切り取って使います
                </AppText>
              </View>
            )}
        </View>
        <View style={styles.actions}>
          <SecondaryButton style={styles.action} icon="image" label="ライブラリ" onPress={() => pickImage()} />
          <SecondaryButton style={styles.action} icon="camera" label="カメラ" onPress={() => pickImage(true)} />
        </View>
      </View>
    </CardFormScreen>
  );
}

const styles = StyleSheet.create({
  // iOS で影が切れないよう、角丸の切り抜きは地のグラデーションだけに付ける
  frame: { height: 420, borderRadius: radii.panel, backgroundColor: colors.background, ...shadows.cardSmall },
  backdrop: { ...StyleSheet.absoluteFillObject, borderRadius: radii.panel },
  stage: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.sm },
  empty: { alignItems: 'center', gap: spacing.xs },
  emptyText: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: spacing.xs, padding: spacing.sm, paddingTop: 0 },
  action: { flex: 1 },
});
