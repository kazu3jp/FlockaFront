import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { apiClient, type CollectionItem } from '@/utils/api';
import { getErrorMessage } from '@/utils/errors';

/** 受け取った名刺を取得し、詳細画面から戻ったときも再取得する */
export function useCollection() {
  const [collection, setCollection] = useState<CollectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const fetchCollection = useCallback(async (isRefresh = false) => {
    const request = ++latestRequest.current;
    setLoading(!isRefresh);
    setRefreshing(isRefresh);
    setError(null);
    try {
      const data = await apiClient.getCollection();
      if (request === latestRequest.current) setCollection(data);
    } catch (err) {
      if (request === latestRequest.current) {
        console.error('コレクションの取得に失敗しました:', err);
        setError(getErrorMessage(err, 'コレクションの取得に失敗しました'));
      }
    } finally {
      if (request === latestRequest.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const onRefresh = useCallback(() => fetchCollection(true), [fetchCollection]);
  const retry = useCallback(() => fetchCollection(), [fetchCollection]);

  useFocusEffect(useCallback(() => {
    fetchCollection();
  }, [fetchCollection]));

  return { collection, loading, refreshing, error, onRefresh, retry };
}
