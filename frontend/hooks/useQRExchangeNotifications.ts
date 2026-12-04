import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient, type QRExchangeLog } from '../utils/api';

const CHECK_INTERVAL_MS = 15_000;

export function useQRExchangeNotifications(enabled: boolean) {
  const [newExchangeLog, setNewExchangeLog] = useState<QRExchangeLog | null>(null);
  const checking = useRef(false);
  const nextCheck = useRef(0);

  useEffect(() => {
    if (!enabled || newExchangeLog) return;
    let current = true;
    let timer: ReturnType<typeof setTimeout>;

    async function check() {
      if (!checking.current && Date.now() >= nextCheck.current) {
        checking.current = true;
        try {
          const { newLogs, logs } = await apiClient.getQRExchangeLogs();
          // サーバー側で通知済みになるため、移動中に届いた結果も保持する。
          if (newLogs > 0 && logs.length) setNewExchangeLog(logs[0]);
        } catch {
          // 通知の失敗で交換操作を中断しない。
        } finally {
          nextCheck.current = Date.now() + CHECK_INTERVAL_MS;
          checking.current = false;
        }
      }
      if (current) schedule();
    }

    function schedule() {
      const delay = checking.current ? CHECK_INTERVAL_MS : Math.max(0, nextCheck.current - Date.now());
      timer = setTimeout(check, delay);
    }

    schedule();
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [enabled, newExchangeLog]);

  const closePreview = useCallback(() => setNewExchangeLog(null), []);
  return { newExchangeLog, showPreview: !!newExchangeLog, closePreview };
}
