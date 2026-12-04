import { useFocusEffect, useLocalSearchParams, usePathname } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { apiClient, type Card } from '@/utils/api';

/**
 * 自分の名刺一覧の取得・選択・プルトゥリフレッシュ。
 * 再取得時は選択中の名刺を維持する。
 * 画面に戻ってきたとき（編集から戻った時など）は再取得する。
 */
export function useMyCards() {
  const pathname = usePathname();
  const { createdCardId } = useLocalSearchParams<{ createdCardId?: string }>();
  const requested = pathname === '/home' ? createdCardId : undefined;
  const request = useRef(0);
  const [cards, setCards] = useState<Card[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // フォーカス時の再取得の判定にだけ使うので ref で持つ
  const hasInitializedRef = useRef(false);
  const refreshingRef = useRef(false);

  const fetchCards = useCallback(async (isRefresh = false) => {
    const current = ++request.current;
    try {
      if (!isRefresh) {
        setIsLoading(true);
      }
      const apiCards = await apiClient.getMyCards();
      if (current !== request.current) return;
      setCards(apiCards);

      // 初期選択を最初の名刺に設定（追加ボタンではない）
      setSelectedId((previous) => apiCards.some(({ id }) => id === previous) ? previous : apiCards[0]?.id ?? null);
    } catch (error) {
      if (current !== request.current) return;
      console.error('Failed to fetch cards:', error);
      Alert.alert('名刺取得エラー', '名刺情報の取得に失敗しました。再度お試しください。', [
        { text: 'OK', style: 'default' },
      ]);
    } finally {
      if (current === request.current) {
        setIsLoading(false);
        hasInitializedRef.current = true;
      }
    }
  }, []);

  const onRefresh = useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    await fetchCards(true);
    refreshingRef.current = false;
    setRefreshing(false);
  }, [fetchCards]);

  // 初回ロード
  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  // 画面がフォーカスされた時にデータを更新（初期化完了後で、かつリフレッシュ中でない場合のみ）
  useFocusEffect(
    useCallback(() => {
      if (hasInitializedRef.current && !refreshingRef.current) {
        fetchCards(true);
      }
    }, [fetchCards])
  );

  const handoff = requested && cards.some(({ id }) => id === requested) ? requested : null;
  return { cards, selectedId: handoff ?? selectedId, setSelectedId, isLoading, refreshing, onRefresh };
}
