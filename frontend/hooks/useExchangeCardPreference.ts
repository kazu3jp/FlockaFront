import { useCallback, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export function useExchangeCardPreference(userId: string | undefined) {
  const [saved, setSaved] = useState<{ owner: string; cardId: string | null } | null>(null);
  const key = userId ? `exchange-card.${userId}` : null;

  useEffect(() => {
    if (!key) return;
    let active = true;
    const load = async () => {
      let cardId = null;
      try {
        cardId = Platform.OS === 'web' ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
      } catch {
        // 保存先が利用できない場合は先頭の名刺を使う。
      }
      if (active) setSaved({ owner: key, cardId });
    };
    void load();
    return () => { active = false; };
  }, [key]);

  const select = useCallback((cardId: string) => {
    if (!key) return;
    setSaved({ owner: key, cardId });
    try {
      if (Platform.OS === 'web') localStorage.setItem(key, cardId);
      else void SecureStore.setItemAsync(key, cardId).catch(() => {});
    } catch {
      // 保存先が利用できない場合も、その場では選択できる。
    }
  }, [key]);

  return { preferredCardId: saved?.owner === key ? saved?.cardId ?? null : null, ready: !key || saved?.owner === key, select };
}
