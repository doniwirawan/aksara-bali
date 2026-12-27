-- Contributors: public names, supporter/maintainer roles, reviewed dictionary edits and quiz words.
-- Run once on a database made before 2026-12-27; mysql-schema.sql already includes it.
ALTER TABLE users
  ADD COLUMN display_name VARCHAR(40) UNIQUE,
  ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'supporter',
  ADD COLUMN maintainer_reason VARCHAR(500),
  ADD COLUMN maintainer_applied_at DATETIME(3);

ALTER TABLE dictionary_suggestions
  ADD COLUMN user_id CHAR(36),
  ADD COLUMN target TEXT COMMENT 'entry being edited: JSON [i,a,s,o,m]',
  ADD COLUMN category VARCHAR(100) COMMENT 'quiz words only',
  ADD COLUMN difficulty VARCHAR(40) COMMENT 'quiz words only',
  ADD COLUMN reviewed_by CHAR(36),
  ADD COLUMN reviewed_at DATETIME(3),
  ADD KEY (status, reviewed_at),
  ADD FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  ADD FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL;
