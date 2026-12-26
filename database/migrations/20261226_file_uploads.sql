CREATE TABLE IF NOT EXISTS file_uploads (
  filename TEXT PRIMARY KEY,
  category VARCHAR(20) NOT NULL CHECK (category IN ('product', 'chat', 'avatar')),
  content_type VARCHAR(120) NOT NULL,
  data BYTEA NOT NULL,
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
