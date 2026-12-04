import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function useExchangeForeground() {
  const [active, setActive] = useState(() => AppState.currentState === 'active' || !AppState.currentState);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => subscription.remove();
  }, []);
  return active;
}
