import { colors, radii, SCREEN_GUTTER, spacing } from '@/constants/theme';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassSurface } from './GlassSurface';

export type SheetProps = {
  children: ReactNode;
  /**
   * 渡すと、下から出るモーダルになる（地は暗く、外を押すと onClose）。
   * 渡さないと、画面の下に置く固定のすりガラスの面（詳細画面の情報欄など）。
   */
  visible?: boolean;
  onClose?: () => void;
  /** 角丸。モックは 32〜36 */
  radius?: number;
  /** 上のつまみを出すか（モーダルの既定は出す） */
  handle?: boolean;
  style?: StyleProp<ViewStyle>;
  /** 中身の下にセーフエリア分の余白を足すか */
  safeArea?: boolean;
};

/** 下から出るすりガラスのシート。上だけ角丸 36。 */
export function Sheet({ visible, onClose, radius = radii.sheet, handle, style, safeArea = true, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const body = (
    <GlassSurface
      radius={0}
      intensity={30}
      style={[
        styles.sheet,
        { borderTopLeftRadius: radius, borderTopRightRadius: radius },
        safeArea && { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.xs },
        visible !== undefined && styles.modalSheet,
        style,
      ]}>
      {(handle ?? visible !== undefined) && <View style={styles.handle} />}
      {children}
    </GlassSurface>
  );

  if (visible === undefined) return body;
  return <SheetModal visible={visible} onClose={onClose}>{body}</SheetModal>;
}

function SheetModal({ visible, onClose, children }: { visible: boolean; onClose?: () => void; children: ReactNode }) {
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) setMounted(true);
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 280 : 200,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [progress, visible]);

  if (!mounted) return null;
  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: progress }]}>
          <Pressable accessibilityLabel="閉じる" accessibilityRole="button" style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={{ transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [480, 0] }) }] }}>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    paddingTop: spacing.lg,
    paddingHorizontal: SCREEN_GUTTER,
    gap: spacing.md,
  },
  // 暗い地の上では白55%だと薄すぎるので、モックの Share.dc.html と同じく地の色 88% を敷く
  modalSheet: { paddingTop: spacing.sm, backgroundColor: 'rgba(246,248,250,0.88)' },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(17,17,19,0.15)' },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  scrim: { backgroundColor: colors.scrim },
});
