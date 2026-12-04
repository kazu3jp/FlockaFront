// Web 版（開発時の見た目確認用）。expo-secure-store は Web で使えないので localStorage に置く。
const TOKEN_KEY = 'authToken';

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export const tokenManager = {
  async save(token: string): Promise<void> {
    storage()?.setItem(TOKEN_KEY, token);
  },

  async get(): Promise<string | null> {
    return storage()?.getItem(TOKEN_KEY) ?? null;
  },

  async remove(): Promise<void> {
    storage()?.removeItem(TOKEN_KEY);
  },
};
