import { useEffect, useReducer, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { apiClient } from '@/utils/api';

const RENEW_EARLY_MS = 15_000;
const RETRY_MS = 5_000;

type Code = { key: string; value: string; cardName: string; expiresAt: number };
const pending = new Map<string, Promise<Code>>();

function generate(key: string, cardId: string) {
  const existing = pending.get(key);
  if (existing) return existing;
  const request = apiClient.generateQRCode(cardId).then(({ qrData, cardName, expiresAt }) => {
    const code = { key, value: qrData, cardName, expiresAt: Date.parse(expiresAt) };
    try {
      const value = JSON.stringify(code);
      if (Platform.OS === 'web') localStorage.setItem(key, value);
      else void SecureStore.setItemAsync(key, value).catch(() => {});
    } catch {
      // 保存できなくても取得したQRは表示できる。
    }
    return code;
  }).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

export function useCardQRCode(userId: string | undefined, cardId: string | null, enabled: boolean, canGenerate: boolean) {
  const key = userId && cardId ? `exchange-qr.${userId}.${cardId}` : null;
  const [code, setCode] = useState<Code | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [attempt, retry] = useReducer((value: number) => value + 1, 0);

  useEffect(() => {
    if (!key || !cardId || !enabled) return;
    let current = true;
    let timer: ReturnType<typeof setTimeout>;
    let expiry: ReturnType<typeof setTimeout>;
    let latest: Code | null = null;

    function show(next: Code) {
      latest = next;
      setCode(next);
      clearTimeout(expiry);
      expiry = setTimeout(() => setCode((shown) => shown === next ? null : shown), Math.max(0, next.expiresAt - Date.now()));
    }

    async function refresh() {
      if (!current || !key || !cardId || !canGenerate) return;
      setFailedKey(null);
      try {
        const next = await generate(key, cardId);
        if (!current) return;
        show(next);
        timer = setTimeout(refresh, Math.max(RETRY_MS, next.expiresAt - Date.now() - RENEW_EARLY_MS));
      } catch {
        if (!current) return;
        setFailedKey(key);
        if (latest && latest.expiresAt > Date.now()) timer = setTimeout(refresh, RETRY_MS);
      }
    }

    async function load() {
      try {
        if (!key) return;
        const raw = Platform.OS === 'web' ? localStorage.getItem(key) : await SecureStore.getItemAsync(key);
        const cached: Code | null = raw ? JSON.parse(raw) : null;
        if (current && cached?.key === key && cached.value && cached.expiresAt > Date.now()) show(cached);
      } catch {
        // キャッシュを読めない場合は新しく取得する。
      }
      if (!current || !canGenerate) return;
      const delay = latest ? latest.expiresAt - Date.now() - RENEW_EARLY_MS : 0;
      if (delay > 0) timer = setTimeout(refresh, delay);
      else void refresh();
    }

    void load();
    return () => {
      current = false;
      clearTimeout(timer);
      clearTimeout(expiry);
    };
  }, [key, cardId, enabled, canGenerate, attempt]);

  const valid = code?.key === key && code.expiresAt > Date.now() ? code : null;
  return {
    qrValue: valid?.value ?? '',
    cachedCardName: valid?.cardName,
    isGeneratingQR: !!key && failedKey !== key && !valid,
    retry,
  };
}
