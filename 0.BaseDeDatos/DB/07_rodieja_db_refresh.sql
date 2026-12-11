-- ============================================================
-- 07_rodieja_db_refresh.sql
-- Single-row provenance: last dump import (filename + when + via)
-- Safe to re-run (IF NOT EXISTS). Apply to each env schema.
-- ============================================================

CREATE TABLE IF NOT EXISTS rodieja_db_refresh (
  id TINYINT NOT NULL PRIMARY KEY DEFAULT 1,
  imported_at DATETIME(3) NOT NULL,
  source_filename VARCHAR(512) NOT NULL,
  source_bytes BIGINT NULL,
  source_sha256 CHAR(64) NULL,
  imported_via VARCHAR(32) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
