type ExchangeQR = {
  type: 'card_exchange';
  cardId: string;
  userId: string;
  token: string;
  timestamp: number;
};

const completed = new Map<string, number>();
const lifetime = 30 * 60 * 1000;

export function parseExchangeQR(value: string): ExchangeQR | null {
  try {
    const data: Partial<ExchangeQR> | null = JSON.parse(value);
    if (data?.type === 'card_exchange' &&
        typeof data.cardId === 'string' && /^[\w-]+$/.test(data.cardId) &&
        typeof data.userId === 'string' && data.userId &&
        typeof data.token === 'string' && data.token &&
        typeof data.timestamp === 'number' && Number.isFinite(data.timestamp)) return data as ExchangeQR;
  } catch {
    // Flocka以外のQRは読み取り画面で案内する。
  }
  return null;
}

export function hasExpired(qr: ExchangeQR) {
  return Date.now() >= qr.timestamp + lifetime;
}

export function wasExchanged(viewerId: string, qr: ExchangeQR) {
  for (const [key, expiresAt] of completed) {
    if (expiresAt <= Date.now()) completed.delete(key);
  }
  return completed.has(JSON.stringify([viewerId, qr.token]));
}

export function rememberExchange(viewerId: string, qr: ExchangeQR) {
  completed.set(JSON.stringify([viewerId, qr.token]), qr.timestamp + lifetime);
}
