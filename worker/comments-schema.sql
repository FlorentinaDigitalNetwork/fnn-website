-- Existing D1 database fnn-comments (table verified 2027-01-02).
-- Additive, idempotent indexes only; never drop or rewrite existing comments.
CREATE INDEX IF NOT EXISTS idx_comments_ip_hash ON comments(ip_hash);
CREATE INDEX IF NOT EXISTS idx_comments_public_daily ON comments(is_admin, created_at);
CREATE INDEX IF NOT EXISTS idx_comments_article_status_id ON comments(article_id,status,id);
CREATE INDEX IF NOT EXISTS idx_comments_status_id ON comments(status,id);
