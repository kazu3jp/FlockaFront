CREATE TABLE idempotency_receipts (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scope TEXT NOT NULL,
    request_key TEXT NOT NULL,
    response_json TEXT NOT NULL,
    PRIMARY KEY (user_id, scope, request_key)
);
