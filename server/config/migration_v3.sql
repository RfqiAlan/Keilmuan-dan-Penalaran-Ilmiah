-- =============================================
-- SIMPAR UKM: Database Migration V3
-- Fitur: Link berbagi arsip (per file / per folder) oleh admin & sekretaris
-- =============================================

CREATE TABLE IF NOT EXISTS share_links (
  id             SERIAL PRIMARY KEY,
  token          VARCHAR(64) UNIQUE NOT NULL,
  archive_id     INT NOT NULL REFERENCES archives(id) ON DELETE CASCADE,
  target_type    VARCHAR(10) NOT NULL CHECK (target_type IN ('file', 'folder')),
  drive_id       VARCHAR(255) NOT NULL,
  target_name    VARCHAR(500) NOT NULL,
  mime_type      VARCHAR(255),
  require_login  BOOLEAN NOT NULL DEFAULT TRUE,
  note           TEXT,
  expires_at     TIMESTAMPTZ,
  revoked_at     TIMESTAMPTZ,
  revoked_by     INT REFERENCES users(id) ON DELETE SET NULL,
  view_count     INT NOT NULL DEFAULT 0,
  last_viewed_at TIMESTAMPTZ,
  created_by     INT REFERENCES users(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_share_links_archive ON share_links(archive_id);
CREATE INDEX IF NOT EXISTS idx_share_links_type ON share_links(target_type);
