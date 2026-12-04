import * as SecureStore from 'expo-secure-store';
import type { User } from './types';

const TOKEN_KEY = 'authToken';
const USER_KEY = 'authUser';

export const tokenManager = {
  async save(token: string): Promise<void> {
    await SecureStore.deleteItemAsync(USER_KEY);
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  },

  async get(): Promise<string | null> {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  },

  async remove(): Promise<void> {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  },

  async saveUser(user: User): Promise<void> {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  },

  async getUser(): Promise<User | null> {
    const value = await SecureStore.getItemAsync(USER_KEY);
    return value ? JSON.parse(value) as User : null;
  },
};
