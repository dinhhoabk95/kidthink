CREATE TABLE IF NOT EXISTS private_blobs (
  bucket TEXT NOT NULL,
  key TEXT NOT NULL,
  content_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  body BLOB NOT NULL,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (bucket, key)
);
CREATE INDEX IF NOT EXISTS private_blobs_expires_idx ON private_blobs (expires_at);
