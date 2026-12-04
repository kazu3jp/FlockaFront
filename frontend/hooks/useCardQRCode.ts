import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { apiClient } from '@/utils/api';

type GeneratedCode = { cardId: string; value: string };

/** 名刺が切り替わった直後に、前の名刺の QR を表示しない。 */
export function useCardQRCode(cardId: string | null) {
  const [code, setCode] = useState<GeneratedCode | null>(null);

  useEffect(() => {
    if (!cardId) return;
    let current = true;

    apiClient.generateQRCode(cardId).then(({ qrData }) => {
      if (current) setCode({ cardId, value: qrData });
    }).catch((error: unknown) => {
      if (!current) return;
      console.error('QRコードの生成に失敗しました', error);
      setCode({ cardId, value: '' });
      Alert.alert('QRコード生成エラー', 'QRコードの生成に失敗しました。再度お試しください。');
    });

    return () => { current = false; };
  }, [cardId]);

  return {
    qrValue: code?.cardId === cardId ? code?.value ?? '' : '',
    isGeneratingQR: cardId !== null && code?.cardId !== cardId,
  };
}
