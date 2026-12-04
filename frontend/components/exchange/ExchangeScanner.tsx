import { AppText, GlassIconButton, GlassSurface, SecondaryButton } from '@/components/glass';
import { useAuth } from '@/contexts/AuthContext';
import * as Haptics from 'expo-haptics';
import { colors, radii, shadows, spacing } from '@/constants/theme';
import { CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, AppState, Linking, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { hasExpired, parseExchangeQR, wasExchanged } from './exchangeQR';
import { ExchangeWithChip } from './ExchangeWithChip';

type Props = {
  cardId: string | null;
  cardName?: string;
  /** 交換に使う名刺の画像（下のチップの小さな名刺） */
  cardImageUri?: string;
  onSelectCard?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** 読み取り枠（モック ExchangeSwitch: 260×260、角丸 32、四隅のガイド 36） */
const GUIDE = 260;
const GUIDE_RADIUS = 32;
const CORNER = 36;
const corners = [
  { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: GUIDE_RADIUS },
  { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: GUIDE_RADIUS },
  { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: GUIDE_RADIUS },
  { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: GUIDE_RADIUS },
] as const;

/**
 * カメラの枠（角丸 28 の暗い面）。カメラを出さないとき（別のページを見ている間など）も同じ枠を置く。
 */
export function ScannerFrame({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.frame, shadows.card, style]}>
      <LinearGradient
        colors={[colors.cameraFrom, colors.cameraTo]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

function Guide({ dim, children }: { dim: boolean; children?: ReactNode }) {
  return (
    <View style={styles.guideArea} pointerEvents="box-none">
      <View style={styles.guide} pointerEvents="box-none">
        {corners.map((corner, index) => <View key={index} pointerEvents="none" style={[styles.corner, corner, dim && styles.cornerDim]} />)}
        {children}
      </View>
    </View>
  );
}

/** フォーカス中かつスキャンページ表示中だけマウントする。 */
export function ExchangeScanner({ cardId, cardName, cardImageUri, onSelectCard, style }: Props) {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [foreground, setForeground] = useState(!AppState.currentState || AppState.currentState === 'active');
  const scanned = useRef(false);
  // 使えない QR を読んだときの案内（枠の上のチップに 2.5 秒出す）
  const [hint, setHint] = useState('');
  const hintTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const { user } = useAuth();

  useEffect(() => () => clearTimeout(hintTimer.current), []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active');
      if (state === 'active') {
        void getPermission().catch(() => Alert.alert('カメラエラー', 'カメラの許可状態を確認できませんでした。'));
      } else {
        setTorch(false);
      }
    });
    return () => subscription.remove();
  }, [getPermission]);

  const scan = (data: string) => {
    if (!cardId || !user || !foreground || scanned.current) return;
    const qr = parseExchangeQR(data);
    const message = !qr ? 'Flockaの交換用QRを読み取ってください'
      : hasExpired(qr) ? '期限切れです。新しいQRを見せてもらってください'
        : qr.userId === user.id ? '相手の交換用QRを読み取ってください'
          : wasExchanged(user.id, qr) ? 'このQRでの交換は完了しています' : '';
    if (message) {
      setHint(message);
      clearTimeout(hintTimer.current);
      hintTimer.current = setTimeout(() => setHint(''), 2500);
      return;
    }
    scanned.current = true;
    void Haptics.selectionAsync().catch(() => {});
    router.push({ pathname: '/card-preview', params: { qrData: data, selectedCardId: cardId, selectedCardName: cardName ?? '' } });
  };

  /** 写真（スクリーンショットなど）に写った QR を読む */
  const scanPhoto = async () => {
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      if (picked.canceled || !picked.assets[0]) return;
      const [code] = await scanFromURLAsync(picked.assets[0].uri, ['qr']);
      if (code?.data) scan(code.data);
      else Alert.alert('QRコードが見つかりません', 'QRコードが写った写真を選んでください。');
    } catch {
      Alert.alert('読み取りエラー', '写真からQRコードを読み取れませんでした。');
    }
  };

  if (!permission?.granted) {
    return (
      <ScannerFrame style={style}>
        {permission && (
          <Guide dim>
            <View style={styles.permission}>
              <AppText variant="body" tone="inverse" style={styles.center}>カメラの許可が必要です</AppText>
              <SecondaryButton
                tone="onDark"
                label={permission.canAskAgain ? 'カメラを許可する' : '設定を開く'}
                onPress={() => {
                  const action = permission.canAskAgain ? requestPermission() : Linking.openSettings();
                  void action.catch(() => Alert.alert('カメラの設定を確認してください', '端末の設定からFlockaのカメラを許可してください。'));
                }}
              />
            </View>
          </Guide>
        )}
      </ScannerFrame>
    );
  }

  return (
    <ScannerFrame style={style}>
      {foreground && <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={cardId ? ({ data }) => scan(data) : undefined}
        onMountError={() => Alert.alert('カメラエラー', 'カメラを起動できませんでした。')}
      />}
      <Guide dim={false}>
        <View pointerEvents="none" style={styles.scrim} />
      </Guide>
      <View pointerEvents="none" style={styles.hint}>
        <GlassSurface radius={radii.pill} tone="dark" intensity={16} style={styles.hintChip}>
          <AppText variant="captionBold" tone="inverse" accessibilityLiveRegion="polite">{hint || 'QRを枠に合わせる'}</AppText>
        </GlassSurface>
      </View>
      <View style={styles.controls}>
        <View style={styles.chipSlot}>
          {!!cardName && <ExchangeWithChip tone="dark" cardName={cardName} imageUri={cardImageUri} onPress={onSelectCard} />}
        </View>
        <View style={styles.buttons}>
          <GlassIconButton tone="dark" name="image" accessibilityLabel="写真から読み取る" onPress={() => void scanPhoto()} />
          <GlassIconButton
            tone={torch ? 'light' : 'dark'}
            name="light"
            accessibilityLabel={torch ? 'ライトを消す' : 'ライトをつける'}
            accessibilityState={{ selected: torch }}
            onPress={() => setTorch(!torch)}
          />
        </View>
      </View>
    </ScannerFrame>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, minHeight: 420, borderRadius: radii.panel, overflow: 'hidden', backgroundColor: colors.cameraTo },
  guideArea: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  guide: { width: GUIDE, maxWidth: '80%', aspectRatio: 1, borderRadius: GUIDE_RADIUS, justifyContent: 'center', alignItems: 'center' },
  // 枠の外を暗くする（枠の中はそのまま見せる）
  scrim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: GUIDE_RADIUS,
    boxShadow: `0 0 0 1000px ${colors.scrim}`,
  },
  corner: { position: 'absolute', width: CORNER, height: CORNER, borderColor: colors.white },
  // カメラが無いときは、四隅を控えめにして説明を主役にする
  cornerDim: { borderColor: colors.glassOnDarkBorder },
  hint: { position: 'absolute', top: spacing.xl + spacing.xs, left: 0, right: 0, alignItems: 'center' },
  hintChip: { height: 36, paddingHorizontal: spacing.sm, justifyContent: 'center' },
  controls: {
    position: 'absolute', left: 20, right: 20, bottom: spacing.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.xs,
  },
  chipSlot: { flexShrink: 1 },
  buttons: { flexDirection: 'row', gap: spacing.xs },
  permission: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs },
  center: { textAlign: 'center' },
});
