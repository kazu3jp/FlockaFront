import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { Dimensions, Keyboard, KeyboardAvoidingView, Platform, StatusBar, View, type StyleProp, type ViewStyle } from 'react-native';

export type KeyboardAvoidingAreaHandle = {
  /**
   * キーボードが出る前に、出たときの分を先に空ける（Android）。画面の下の方の入力欄の onFocus で呼ぶ。
   * 入力欄がキーボードに隠れない位置まで先に上がるので、pan で画面ごとずれない（二重にずれない）。
   */
  reserve: () => void;
};

type Props = { style?: StyleProp<ViewStyle>; children: ReactNode; ref?: Ref<KeyboardAvoidingAreaHandle> };

/** 前回キーボードで空けた量。まだ出ていなければ画面の高さの 36% と見込む */
let lastOverlap: number | null = null;

/**
 * キーボードが出たら、中身の下をキーボードの分だけ空ける（下に固定した主ボタンをキーボードの上に出す）。
 * iOS は KeyboardAvoidingView（padding）。
 * Android は KeyboardAvoidingView の height だと、edge-to-edge でキーボードを閉じたときの
 * keyboardDidHide の座標がずれて、下に 40dp ほどの空きが残る。ここでは閉じたら必ず 0 に戻す。
 * app.json は softwareKeyboardLayoutMode: pan なので、入力欄が画面の下の方にある画面では
 * 画面ごと上にずれる（pan）のと二重になる。そういう画面では、入力欄の onFocus で ref の reserve() を呼ぶ。
 */
export function KeyboardAvoidingArea({ style, children, ref }: Props) {
  if (Platform.OS === 'ios') {
    return <KeyboardAvoidingView behavior="padding" style={style}>{children}</KeyboardAvoidingView>;
  }
  if (Platform.OS !== 'android') return <View style={style}>{children}</View>;
  return <AndroidKeyboardArea style={style} ref={ref}>{children}</AndroidKeyboardArea>;
}

function AndroidKeyboardArea({ style, children, ref: handleRef }: Props) {
  const ref = useRef<View>(null);
  const [bottom, setBottom] = useState(0);

  useImperativeHandle(handleRef, () => ({
    reserve: () => {
      if (!Keyboard.isVisible()) setBottom(lastOverlap ?? Math.round(Dimensions.get('window').height * 0.36));
    },
  }), []);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      const keyboardTop = event.endCoordinates.screenY;
      // 自分の下端がキーボードにどれだけ重なるか（下の空きは padding なので、外形の下端は変わらない）。
      // measureInWindow の y はステータスバーの下からの値（edge-to-edge でも）、screenY は画面の上からの値なので、
      // ステータスバーの高さを足してそろえる（Pixel 9 で確認）
      const statusBar = StatusBar.currentHeight ?? 0;
      ref.current?.measureInWindow((_x, y, _width, height) => {
        const overlap = Math.max(0, Math.round(statusBar + y + height - keyboardTop));
        lastOverlap = overlap;
        setBottom(overlap);
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setBottom(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return <View ref={ref} style={[style, { paddingBottom: bottom }]}>{children}</View>;
}
