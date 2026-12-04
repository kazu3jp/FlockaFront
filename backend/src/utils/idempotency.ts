type Scope = 'card-create' | 'qr-request' | 'qr-token';

export function readReceipt(db: D1Database, userId: string, scope: Scope, key: string) {
  return db.prepare(
    'SELECT response_json FROM idempotency_receipts WHERE user_id = ? AND scope = ? AND request_key = ?'
  ).bind(userId, scope, key).first<string>('response_json');
}

export function insertReceipt(db: D1Database, userId: string, scope: Scope, key: string, response: string) {
  return db.prepare(
    'INSERT INTO idempotency_receipts (user_id, scope, request_key, response_json) VALUES (?, ?, ?, ?)'
  ).bind(userId, scope, key, response);
}
