import { CARD_HEIGHT_MM, CARD_WIDTH_MM } from '@/constants/card';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

// 出力サイズ（ピクセル）: 名刺サイズ（mm）の10倍 = 910×550px
const OUTPUT_WIDTH = CARD_WIDTH_MM * 10;
const OUTPUT_HEIGHT = CARD_HEIGHT_MM * 10;

/** 画像を選んで名刺サイズにクロップ・リサイズ・圧縮する。キャンセル時は null */
export async function pickCardImage(camera = false): Promise<string | null> {
  if (camera && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    Alert.alert('カメラの許可が必要です');
    return null;
  }

  const pick = camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const result = await pick({
    mediaTypes: ['images'],
    allowsEditing: true, // 編集を有効にして強制クロップ
    aspect: [CARD_WIDTH_MM, CARD_HEIGHT_MM], // 名刺の実際のサイズ比率（91mm × 55mm）
    quality: 0.8, // 圧縮品質80%
  });

  if (result.canceled) return null;

  const originalUri = result.assets[0].uri;
  try {
    const manipulatedImage = await ImageManipulator.manipulateAsync(
      originalUri,
      [{ resize: { width: OUTPUT_WIDTH, height: OUTPUT_HEIGHT } }],
      {
        compress: 0.7, // 70%圧縮
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );
    return manipulatedImage.uri;
  } catch (error) {
    console.error('Image processing failed:', error);
    // 処理に失敗した場合は元の画像を使用
    return originalUri;
  }
}
