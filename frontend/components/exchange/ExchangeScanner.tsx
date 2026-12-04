import { useAuth } from '@/contexts/AuthContext';
import * as Haptics from 'expo-haptics';
import { hasExpired, parseExchangeQR, wasExchanged } from './exchangeQR';
import { GlassIconButton, GlassSurface, PrimaryButton } from '@/components/glass';
import { colors, fonts } from '@/constants/theme';
import { MaterialIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  cardId: string | null;
  cardName?: string;
  onSelectCard?: () => void;
};

const corners = [
  { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 18 },
  { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 18 },
  { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 18 },
  { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 18 },
] as const;

/** フォーカス中かつスキャンページ表示中だけマウントする。 */
export function ExchangeScanner({ cardId, cardName, onSelectCard }: Props) {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [foreground, setForeground] = useState(!AppState.currentState || AppState.currentState === 'active');
  const scanned = useRef(false);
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

  return (
    <View style={styles.frame}>
      {permission?.granted ? (
        <>
          {foreground && <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torch}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={cardId ? ({ data }) => scan(data) : undefined}
            onMountError={() => Alert.alert('カメラエラー', 'カメラを起動できませんでした。')}
          />}
          <Text pointerEvents="none" accessibilityLiveRegion="polite" style={styles.hint}>{hint || 'QRコードを枠の中に合わせてください'}</Text>
          <View pointerEvents="none" style={styles.guide}>
            {corners.map((corner, index) => <View key={index} style={[styles.corner, corner]} />)}
          </View>
          <View style={styles.controls}>
            <Pressable onPress={onSelectCard} disabled={!onSelectCard} accessibilityRole={onSelectCard ? 'button' : undefined}>
              <GlassSurface style={styles.chip} radius={999}>
                <MaterialIcons name="badge" size={18} color={colors.text} />
                <Text numberOfLines={1} style={styles.chipText}>{cardName || '選択した名刺'} で交換</Text>
                {onSelectCard && <MaterialIcons name="expand-more" size={18} color={colors.text} />}
              </GlassSurface>
            </Pressable>
            <GlassIconButton
              accessibilityLabel={torch ? 'ライトを消す' : 'ライトをつける'}
              accessibilityState={{ selected: torch }}
              icon={<MaterialIcons name={torch ? 'flash-on' : 'flash-off'} size={22} color={colors.text} />}
              onPress={() => setTorch(!torch)}
            />
          </View>
        </>
      ) : permission && (
        <View style={styles.permission}>
          <Text style={styles.hint}>読み取りにはカメラの許可が必要です</Text>
          <PrimaryButton
            label={permission.canAskAgain ? 'カメラを許可する' : '設定を開く'}
            onPress={() => {
              const action = permission.canAskAgain ? requestPermission() : Linking.openSettings();
              void action.catch(() => Alert.alert('カメラの設定を確認してください', '端末の設定からFlockaのカメラを許可してください。'));
            }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 0.74, maxHeight: 480, borderRadius: 28, backgroundColor: '#252529', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  hint: { color: colors.white, fontFamily: fonts.bold, textAlign: 'center', marginBottom: 24, textShadowColor: '#000', textShadowRadius: 4 },
  guide: { width: '65%', maxWidth: 224, aspectRatio: 1 },
  corner: { position: 'absolute', width: 28, height: 28, borderColor: colors.white },
  controls: { position: 'absolute', bottom: 16, left: 12, right: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  chip: { maxWidth: 210, minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 6 },
  chipText: { color: colors.text, fontFamily: fonts.bold, flexShrink: 1 },
  permission: { padding: 16, alignItems: 'center' },
});
