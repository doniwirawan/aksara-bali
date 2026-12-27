-- Personal API keys for the REST API and MCP server.
-- Run once on a database made before 2026-12-27; mysql-schema.sql already includes it.
CREATE TABLE IF NOT EXISTS api_keys (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(60) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE COMMENT 'sha256; the key itself is shown once and never stored',
  created_at DATETIME(3) NOT NULL,
  last_used_at DATETIME(3),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
