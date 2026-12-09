-- =============================================
-- SIMPAR UKM: Database Migration V4
-- Fitur: Checkout banyak arsip (file/folder) dalam satu pengajuan akses
-- =============================================

CREATE TABLE IF NOT EXISTS access_request_batches (
  id         SERIAL PRIMARY KEY,
  user_id    INT REFERENCES users(id) ON DELETE CASCADE,
  reason     TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Setiap arsip tetap satu baris access_requests (cek akses tidak berubah);
-- batch_id hanya mengelompokkan baris yang diajukan bersama.
ALTER TABLE access_requests
  ADD COLUMN IF NOT EXISTS batch_id INT REFERENCES access_request_batches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_access_requests_batch ON access_requests(batch_id);
