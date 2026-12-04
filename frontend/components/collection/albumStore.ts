import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

import { apiClient, type CollectionItem } from '@/utils/api';

type Snapshot = { collection: CollectionItem[]; filterId: string | null };

const empty: Snapshot = { collection: [], filterId: null };

function createAlbumStore(account: string) {
  const key = `album-v1-${encodeURIComponent(account)}`;
  const path = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}${key}.json` : null;
  let snapshot = empty;
  let revision = 0;
  let writes = Promise.resolve();
  let hydration: Promise<void> | undefined;
  let request: Promise<void> | undefined;
  const memoRequests = new Map<string, Promise<boolean>>();
  const drafts = new Map<string, string>();
  const listeners = new Set<() => void>();

  function publish(next: Snapshot, persist = true) {
    snapshot = next;
    for (const listener of listeners) listener();
    if (!persist) return;

    writes = writes.then(async () => {
      const json = JSON.stringify(next);
      if (Platform.OS === 'web') globalThis.localStorage.setItem(key, json);
      else if (path) await FileSystem.writeAsStringAsync(path, json);
    }).catch(() => {
      // 保存領域に書けなくても、その場では一覧を使える。
    });
  }

  function hydrate() {
    hydration ??= (async () => {
      const initial = snapshot;
      try {
        const json = Platform.OS === 'web'
          ? globalThis.localStorage.getItem(key)
          : path && (await FileSystem.getInfoAsync(path)).exists
            ? await FileSystem.readAsStringAsync(path)
            : null;
        if (!json || initial !== snapshot) return;
        const cached: Snapshot = JSON.parse(json);
        if (Array.isArray(cached.collection) && (cached.filterId === null || typeof cached.filterId === 'string')) {
          publish(cached, false);
        }
      } catch {
        // キャッシュに問題があれば通信で再取得する。
      }
    })();
    return hydration;
  }

  const store = {
    drafts,
    hydrate,
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    refresh() {
      request ??= (async () => {
        await hydrate();
        let version: number;
        let collection: CollectionItem[];
        do {
          version = revision;
          collection = await apiClient.getCollection();
        } while (version !== revision);
        publish({ ...snapshot, collection });
      })().finally(() => { request = undefined; });
      return request;
    },
    async select(filterId: string | null) {
      await hydrate();
      publish({ ...snapshot, filterId });
    },
    saveMemo(id: string, value: string) {
      const previous = memoRequests.get(id) ?? Promise.resolve(false);
      const request = previous.catch(() => false).then(async () => {
        if (drafts.get(id) !== value) return !drafts.has(id);
        await apiClient.updateExchangeMemo(id, value);
        store.update(id, value);
        if (drafts.get(id) === value) drafts.delete(id);
        return true;
      }).finally(() => {
        if (memoRequests.get(id) === request) memoRequests.delete(id);
      });
      memoRequests.set(id, request);
      return request;
    },
    async remove(id: string) {
      await memoRequests.get(id)?.catch(() => false);
      await apiClient.deleteExchange(id);
      drafts.delete(id);
      store.update(id);
    },
    update(id: string, memo?: string) {
      revision += 1;
      const collection = memo === undefined
        ? snapshot.collection.filter(item => item.id !== id)
        : snapshot.collection.map(item => item.id === id ? { ...item, memo } : item);
      publish({ ...snapshot, collection });
    },
  };
  return store;
}

const stores = new Map<string, ReturnType<typeof createAlbumStore>>();

export function getAlbumStore(account: string) {
  let store = stores.get(account);
  if (!store) {
    store = createAlbumStore(account);
    stores.set(account, store);
  }
  return store;
}

export const emptyAlbum = { ...createAlbumStore(''), refresh: async () => {} };
