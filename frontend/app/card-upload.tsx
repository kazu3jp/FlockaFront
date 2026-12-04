import { CardFormScreen } from '@/components/card/CardFormScreen';
import { pushInputBasicInfo } from '@/components/card/cardUploadFlow';
import { pickCardImage } from '@/components/card/pickCardImage';
import { AppText, Icon, MeishiCard, PrimaryButton, SecondaryButton } from '@/components/glass';
import { colors, radii, shadows, spacing } from '@/constants/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { useCardDraft } from '@/components/card/useCardDraft';
import { useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

export default function CardUpload() {
  // 作成の途中は下書きとして端末に残し、アプリを閉じても続きから作れる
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
      Alert.alert('写真を開けませんでした', 'もう一度お試しください。');
    } finally {
      picking.current = false;
      setBusy(false);
    }
  };

  const status = !ready ? '下書きを読み込み中…'
    : busy ? '写真を準備中…'
      : !image ? '写真を選ぶと次へ進めます'
        : name.trim() || bio.trim() ? '下書きの続きから作成できます' : undefined;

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
      footer={
        <>
          {!!status && <AppText variant="caption" tone="muted" accessibilityLiveRegion="polite" style={styles.status}>{status}</AppText>}
          <PrimaryButton label="次へ" disabled={!image || busy || !ready} onPress={handleNext} />
        </>
      }>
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
          <SecondaryButton style={styles.action} icon="image" label="ライブラリ" disabled={!ready || busy} onPress={() => pickImage()} />
          <SecondaryButton style={styles.action} icon="camera" label="カメラ" disabled={!ready || busy} onPress={() => pickImage(true)} />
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
  status: { textAlign: 'center' },
});
