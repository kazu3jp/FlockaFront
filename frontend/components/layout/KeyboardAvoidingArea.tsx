import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Keyboard, StatusBar, KeyboardAvoidingView, Platform, View, type StyleProp, type ViewStyle } from 'react-native';

type Props = { style?: StyleProp<ViewStyle>; children: ReactNode };

/**
 * キーボードが出たら、中身の下をキーボードの分だけ空ける（下に固定した主ボタンをキーボードの上に出す）。
 * iOS は KeyboardAvoidingView（padding）。
 * Android は KeyboardAvoidingView の height だと、edge-to-edge でキーボードを閉じたときの
 * keyboardDidHide の座標がずれて、下に 40dp ほどの空きが残る。ここでは閉じたら必ず 0 に戻す。
 * app.json は softwareKeyboardLayoutMode: pan なので、入力欄が画面の下の方にある画面では
 * 画面ごと上にずれる（pan）のと二重にならないよう、使うのは入力欄が上にある画面だけにする。
 */
export function KeyboardAvoidingArea({ style, children }: Props) {
  if (Platform.OS === 'ios') {
    return <KeyboardAvoidingView behavior="padding" style={style}>{children}</KeyboardAvoidingView>;
  }
  if (Platform.OS !== 'android') return <View style={style}>{children}</View>;
  return <AndroidKeyboardArea style={style}>{children}</AndroidKeyboardArea>;
}

function AndroidKeyboardArea({ style, children }: Props) {
  const ref = useRef<View>(null);
  const [bottom, setBottom] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      const keyboardTop = event.endCoordinates.screenY;
      // 自分の下端がキーボードにどれだけ重なるか（いま空けている分は除いて測る）。
      // measureInWindow の y はステータスバーの下からの値（edge-to-edge でも）、screenY は画面の上からの値なので、
      // ステータスバーの高さを足してそろえる（Pixel 9 で確認）
      const statusBar = StatusBar.currentHeight ?? 0;
      ref.current?.measureInWindow((_x, y, _width, height) => {
        setBottom((current) => Math.max(0, Math.round(statusBar + y + height + current - keyboardTop)));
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
