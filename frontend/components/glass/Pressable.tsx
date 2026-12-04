import { forwardRef } from 'react';
import { Pressable as NativePressable, type PressableProps, type View } from 'react-native';

/** NativeWind の変換を外すための印（react-native-css-interop の wrapJSX が見て、取り除く） */
const noInterop = { cssInterop: false } as object;

/**
 * react-native の Pressable と同じもの。
 * NativeWind（react-native-css-interop 0.1）を通すと、Android で style に渡した関数
 * （`style={({ pressed }) => ...}`）が捨てられ、ボタンの地や高さが消える。
 * cssInterop={false} でその変換を通さないようにする（className は使えない）。
 * style を関数で渡すときは、react-native ではなくこちらを使う。
 */
export const Pressable = forwardRef<View, PressableProps>(function Pressable(props, ref) {
  return <NativePressable {...noInterop} {...props} ref={ref} />;
});
