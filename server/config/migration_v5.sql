-- Link berbagi hanya bisa dibuka pengguna terdaftar yang dipilih pengurus.
CREATE TABLE IF NOT EXISTS share_link_recipients (
  share_link_id INT NOT NULL REFERENCES share_links(id) ON DELETE CASCADE,
  user_id       INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (share_link_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_share_link_recipients_user ON share_link_recipients(user_id);
