-- Active time per page, for the admin's visits page.
-- Run once on a database made before 2026-12-27; mysql-schema.sql already includes it.
CREATE TABLE IF NOT EXISTS page_time (
  id CHAR(16) PRIMARY KEY COMMENT 'made by the browser, so a repeated send counts once',
  visit CHAR(16) NOT NULL COMMENT 'random per visit, not linked to a person or account',
  path VARCHAR(200) NOT NULL,
  seconds INT NOT NULL,
  created_at DATETIME(3) NOT NULL,
  KEY (created_at)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
