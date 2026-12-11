"""Import a Production .sql.gz into the four local Docker schemas + provenance.

Usage:
  python import_envs_from_dump.py C:\\Users\\kcamp\\Downloads\\sistema_vehicular_YYYYMMDD_HHMMSS.sql.gz

Rewrites schema name per target, then upserts rodieja_db_refresh
(imported_via='pipeline') in each schema.
"""
from __future__ import annotations

import gzip
import hashlib
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

CONTAINER = "SistemaPrincipal"
USER = "root"
PASSWORD = "123456"
TARGETS = (
    "sistema_vehicular",
    "sistema_vehicular_development",
    "sistema_vehicular_stage",
    "sistema_vehicular_uat",
)

ENSURE_DDL = """
CREATE TABLE IF NOT EXISTS rodieja_db_refresh (
  id TINYINT NOT NULL PRIMARY KEY DEFAULT 1,
  imported_at DATETIME(3) NOT NULL,
  source_filename VARCHAR(512) NOT NULL,
  source_bytes BIGINT NULL,
  source_sha256 CHAR(64) NULL,
  imported_via VARCHAR(32) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
"""


def _mariadb(args: list[str], input_bytes: bytes | None = None) -> None:
    cmd = [
        "docker",
        "exec",
        "-i",
        CONTAINER,
        "mariadb",
        f"-u{USER}",
        f"-p{PASSWORD}",
        *args,
    ]
    r = subprocess.run(cmd, input=input_bytes, capture_output=True)
    if r.returncode != 0:
        err = (r.stderr or r.stdout or b"").decode("utf-8", errors="replace")
        raise RuntimeError(err)


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    dump_path = Path(sys.argv[1]).expanduser().resolve()
    if not dump_path.is_file():
        print(f"Missing dump: {dump_path}", file=sys.stderr)
        return 1

    raw_gz = dump_path.read_bytes()
    sha256 = hashlib.sha256(raw_gz).hexdigest()
    source_bytes = len(raw_gz)
    source_filename = dump_path.name
    print(f"Reading {dump_path} ({source_bytes} bytes, sha256={sha256[:12]}…)", flush=True)
    text = gzip.decompress(raw_gz).decode("utf-8", errors="replace")
    print(f"Uncompressed chars: {len(text)}", flush=True)

    imported_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")[:-3]

    for target in TARGETS:
        print(f"--- {target}: DROP+CREATE", flush=True)
        ddl = (
            f"DROP DATABASE IF EXISTS `{target}`; "
            f"CREATE DATABASE `{target}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
        )
        _mariadb(["-e", ddl])

        print(f"--- {target}: import with schema rewrite", flush=True)
        rewritten = text.replace("`sistema_vehicular`", f"`{target}`")
        rewritten = rewritten.replace("USE `sistema_vehicular`", f"USE `{target}`")
        rewritten = rewritten.replace("USE sistema_vehicular;", f"USE {target};")
        _mariadb([target], rewritten.encode("utf-8"))

        print(f"--- {target}: provenance", flush=True)
        _mariadb([target, "-e", ENSURE_DDL])
        # Escape single quotes in filename for SQL literal
        safe_name = source_filename.replace("\\", "\\\\").replace("'", "''")
        upsert = (
            "REPLACE INTO rodieja_db_refresh "
            "(id, imported_at, source_filename, source_bytes, source_sha256, imported_via) VALUES "
            f"(1, '{imported_at}', '{safe_name}', {source_bytes}, '{sha256}', 'pipeline');"
        )
        _mariadb([target, "-e", upsert])
        print(f"--- {target}: OK", flush=True)

    print("Verifying…", flush=True)
    verify = (
        "SELECT table_schema, COUNT(*) AS tables FROM information_schema.tables "
        "WHERE table_schema IN ("
        "'sistema_vehicular','sistema_vehicular_development',"
        "'sistema_vehicular_stage','sistema_vehicular_uat'"
        ") GROUP BY table_schema ORDER BY table_schema;"
    )
    _mariadb(["-e", verify])
    # Show provenance
    for target in TARGETS:
        _mariadb(
            [
                "-e",
                f"SELECT '{target}' AS schema_name, imported_at, source_filename, imported_via "
                f"FROM `{target}`.rodieja_db_refresh WHERE id=1;",
            ]
        )
    print("DONE", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
