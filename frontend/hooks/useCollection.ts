import { useFocusEffect } from 'expo-router';
import { useCallback, useState, useSyncExternalStore } from 'react';

import { emptyAlbum, getAlbumStore } from '@/components/collection/albumStore';
import { useAuth } from '@/contexts/AuthContext';

export function useAlbumStore() {
  const { user } = useAuth();
  const store = user ? getAlbumStore(user.id) : emptyAlbum;
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return { store, ...snapshot };
}

export function useCollection() {
  const { store, collection, filterId } = useAlbumStore();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCollection = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError(null);
    try {
      await store.refresh();
    } catch {
      setError('アルバムを更新できませんでした。通信を確認して再試行してください。');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [store]);

  const onRefresh = useCallback(() => fetchCollection(true), [fetchCollection]);
  const retry = useCallback(() => fetchCollection(), [fetchCollection]);
  useFocusEffect(useCallback(() => { void retry(); }, [retry]));

  return { collection, filterId, select: store.select, loading: loading && collection.length === 0, refreshing, error, onRefresh, retry };
}
