-- Aksara Bali tables for MySQL 8 / MariaDB. Safe to re-run.
-- Times are UTC. The app writes them; there are no column defaults.
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  email VARCHAR(200) NOT NULL UNIQUE,
  password_hash VARCHAR(255),
  display_name VARCHAR(40) UNIQUE COMMENT 'public; the email never is',
  role VARCHAR(20) NOT NULL DEFAULT 'supporter' COMMENT 'supporter | maintainer',
  maintainer_reason VARCHAR(500),
  maintainer_applied_at DATETIME(3),
  email_confirmed_at DATETIME(3),
  last_sign_in_at DATETIME(3),
  created_at DATETIME(3) NOT NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS api_keys (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(60) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE COMMENT 'sha256; the key itself is shown once and never stored',
  created_at DATETIME(3) NOT NULL,
  last_used_at DATETIME(3),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash CHAR(64) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auth_attempts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  bucket CHAR(64) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  KEY (bucket, created_at),
  KEY (created_at)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36),
  input_length INT NOT NULL,
  output_length INT NOT NULL DEFAULT 0,
  mode VARCHAR(40) NOT NULL DEFAULT 'latin_to_bali',
  locale VARCHAR(8) NOT NULL DEFAULT 'id',
  created_at DATETIME(3) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quiz_results (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36),
  score INT NOT NULL,
  total INT NOT NULL,
  accuracy INT NOT NULL,
  max_streak INT NOT NULL DEFAULT 0,
  difficulty VARCHAR(40) NOT NULL DEFAULT 'all',
  time_seconds INT,
  created_at DATETIME(3) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS writing_checks (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36),
  word_latin VARCHAR(200) NOT NULL,
  score INT NOT NULL,
  precision_pct INT,
  recall_pct INT,
  passed TINYINT(1) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS events (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id CHAR(36),
  type VARCHAR(40) NOT NULL,
  name VARCHAR(200) NOT NULL,
  path VARCHAR(200),
  locale VARCHAR(8),
  created_at DATETIME(3) NOT NULL,
  KEY (type, name),
  KEY (created_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS page_time (
  id CHAR(16) PRIMARY KEY COMMENT 'made by the browser, so a repeated send counts once',
  visit CHAR(16) NOT NULL COMMENT 'random per visit, not linked to a person or account',
  path VARCHAR(200) NOT NULL,
  seconds INT NOT NULL,
  created_at DATETIME(3) NOT NULL,
  KEY (created_at)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS email_leads (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(200) NOT NULL,
  source VARCHAR(60),
  locale VARCHAR(8),
  path VARCHAR(200),
  created_at DATETIME(3) NOT NULL,
  KEY (created_at)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blog_posts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(200) NOT NULL UNIQUE,
  title VARCHAR(500) NOT NULL,
  title_en VARCHAR(500),
  excerpt TEXT,
  excerpt_en TEXT,
  content MEDIUMTEXT,
  content_en MEDIUMTEXT,
  category VARCHAR(100) NOT NULL DEFAULT 'Umum',
  tags TEXT COMMENT 'JSON array',
  image_url TEXT,
  image_credit TEXT,
  image_credit_url TEXT,
  image_source_url TEXT,
  published TINYINT(1) NOT NULL DEFAULT 0,
  author VARCHAR(200) NOT NULL DEFAULT 'Doni Wirawan',
  read_time VARCHAR(40) DEFAULT '5 menit',
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS faq_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  category VARCHAR(100) NOT NULL DEFAULT 'Umum',
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME(3) NOT NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS practice_words (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  latin VARCHAR(200) NOT NULL,
  meaning TEXT,
  category VARCHAR(100),
  difficulty VARCHAR(40) NOT NULL DEFAULT 'easy',
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL,
  KEY (difficulty)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS dictionary_suggestions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  kind VARCHAR(10) NOT NULL DEFAULT 'add' COMMENT 'add | edit | flag | quiz (andap = word, indonesian = meaning) | script (report: indonesian = input, reported_entry = output, andap = correct)',
  entry_id BIGINT,
  indonesian VARCHAR(200) NOT NULL,
  andap VARCHAR(200),
  singgih VARCHAR(200),
  sor VARCHAR(200),
  mider VARCHAR(200),
  note TEXT,
  contributor VARCHAR(100),
  reported_entry VARCHAR(300),
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at DATETIME(3) NOT NULL,
  user_id CHAR(36),
  target TEXT COMMENT 'entry being edited: JSON [i,a,s,o,m]',
  category VARCHAR(100) COMMENT 'quiz words only',
  difficulty VARCHAR(40) COMMENT 'quiz words only',
  reviewed_by CHAR(36),
  reviewed_at DATETIME(3),
  KEY (status, reviewed_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS dictionary_entries (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  indonesian TEXT NOT NULL,
  andap TEXT,
  singgih TEXT,
  sor TEXT,
  mider TEXT,
  source VARCHAR(200),
  created_at DATETIME(3) NOT NULL,
  KEY (indonesian(100))
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
