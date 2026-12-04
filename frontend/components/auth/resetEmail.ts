import { useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useState } from 'react';
import { Platform } from 'react-native';

const key = 'passwordResetEmail';
const lifetime = 60 * 60 * 1000;

export async function rememberResetEmail(email: string) {
  const value = JSON.stringify({ email, expiresAt: Date.now() + lifetime });
  if (Platform.OS === 'web') {
    globalThis.sessionStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

export function usePendingResetEmail() {
  const [email, setEmail] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    async function readEmail() {
      const value = Platform.OS === 'web'
        ? globalThis.sessionStorage.getItem(key)
        : await SecureStore.getItemAsync(key);
      if (!value || !active) return;
      const entry = JSON.parse(value);
      if (typeof entry.email === 'string' && entry.expiresAt > Date.now()) {
        setEmail(entry.email);
      }
    }
    setEmail('');
    void readEmail().catch(() => {});
    return () => { active = false; };
  }, []));
  return email;
}
