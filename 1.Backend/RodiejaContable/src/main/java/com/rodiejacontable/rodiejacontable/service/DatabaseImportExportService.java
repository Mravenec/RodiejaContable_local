package com.rodiejacontable.rodiejacontable.service;

import com.rodiejacontable.rodiejacontable.repository.interfaces.IDatabaseImportExportRepository;
import com.rodiejacontable.rodiejacontable.service.interfaces.IDatabaseImportExportService;
import com.zaxxer.hikari.HikariDataSource;
import com.zaxxer.hikari.HikariPoolMXBean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.sql.DataSource;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Orchestrates database export/import via {@link IDatabaseImportExportRepository}.
 */
@Service
public class DatabaseImportExportService implements IDatabaseImportExportService {

    private static final Logger log = LoggerFactory.getLogger(DatabaseImportExportService.class);

    private static final String ENSURE_REFRESH_DDL = """
            CREATE TABLE IF NOT EXISTS rodieja_db_refresh (
              id TINYINT NOT NULL PRIMARY KEY DEFAULT 1,
              imported_at DATETIME(3) NOT NULL,
              source_filename VARCHAR(512) NOT NULL,
              source_bytes BIGINT NULL,
              source_sha256 CHAR(64) NULL,
              imported_via VARCHAR(32) NOT NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
            """;

    private static final String UPSERT_REFRESH = """
            REPLACE INTO rodieja_db_refresh
              (id, imported_at, source_filename, source_bytes, source_sha256, imported_via)
            VALUES (1, ?, ?, ?, ?, ?)
            """;

    private final IDatabaseImportExportRepository repository;
    private final DataSource dataSource;

    public DatabaseImportExportService(IDatabaseImportExportRepository repository, DataSource dataSource) {
        this.repository = repository;
        this.dataSource = dataSource;
    }

    @Override
    public Resource exportDownload() {
        Map<String, String> paths = repository.runExport();
        String full = paths.get("full");
        if (full == null || full.isBlank()) {
            throw new IllegalStateException("Export did not produce a .sql.gz file");
        }
        Path path = Path.of(full);
        if (!Files.isRegularFile(path)) {
            throw new IllegalStateException("Full dump missing: " + path);
        }
        return new FileSystemResource(path);
    }

    @Override
    @CacheEvict(value = "vehiculosHierarchy", allEntries = true)
    public Map<String, String> importSql(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("SQL file is required");
        }
        String name = file.getOriginalFilename() != null ? file.getOriginalFilename() : "upload.sql.gz";
        String lower = name.toLowerCase(Locale.ROOT);
        if (!(lower.endsWith(".sql") || lower.endsWith(".sql.gz") || lower.endsWith(".gz"))) {
            throw new IllegalArgumentException("Only .sql or .sql.gz files are accepted");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new IllegalStateException("Cannot read upload: " + e.getMessage(), e);
        }
        Path saved = repository.saveUpload(bytes, name);
        repository.runImportFullSql(saved);
        // DROP DATABASE invalidates open pooled connections — refresh so screens see restored data
        refreshConnectionPool();
        recordRefreshProvenance(name, bytes.length, sha256Hex(bytes), "ui");
        Map<String, String> result = new LinkedHashMap<>();
        result.put("mode", "full");
        result.put("uploaded", saved.toString());
        result.put("mensaje", "Import completed");
        result.put("poolRefreshed", "true");
        result.put("sourceFilename", name);
        return result;
    }

    @Override
    public Map<String, Object> status() {
        Path base = repository.getBaseDir();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("baseDir", base.toString());
        out.put("baseDirExists", Files.isDirectory(base));
        out.put("datosSql", fileInfo(base.resolve("DB/04_datos.sql")));
        out.put("schemaSnapshot", fileInfo(base.resolve("DB/_schema_from_live.sql")));
        out.put("exportDbPy", Files.isRegularFile(base.resolve("export_db.py")));
        out.put("importDbPy", Files.isRegularFile(base.resolve("import_db.py")));
        out.put("loadDataPy", Files.isRegularFile(base.resolve("load_data.py")));
        // Required for FE download stamp (PROD_/LOCAL_/…). Dropping this regresses
        // Production downloads to LOCAL_ when CORS hides Content-Disposition.
        out.put("exportPrefix", repository.getExportPrefix());
        out.put("lastRefresh", readRefreshProvenance());
        return out;
    }

    /**
     * After DROP + restore, Hikari may keep dead connections to the old schema.
     * Soft-evict and validate with a fresh connection.
     */
    private void refreshConnectionPool() {
        try {
            HikariDataSource hikari = dataSource.unwrap(HikariDataSource.class);
            HikariPoolMXBean pool = hikari.getHikariPoolMXBean();
            if (pool != null) {
                pool.softEvictConnections();
                log.info("[DB ImportExport] Hikari softEvictConnections() after import");
            }
        } catch (SQLException e) {
            log.warn("[DB ImportExport] Could not unwrap HikariDataSource: {}", e.getMessage());
        }
        try (Connection c = dataSource.getConnection()) {
            c.createStatement().execute("SELECT 1");
        } catch (SQLException e) {
            log.warn("[DB ImportExport] Post-import connectivity check failed: {}", e.getMessage());
        }
    }

    private void recordRefreshProvenance(String filename, long bytes, String sha256, String via) {
        try (Connection c = dataSource.getConnection();
             Statement ensure = c.createStatement();
             PreparedStatement ps = c.prepareStatement(UPSERT_REFRESH)) {
            ensure.execute(ENSURE_REFRESH_DDL);
            // Store UTC wall clock in DATETIME (no zone); pair with UTC read below.
            ps.setObject(1, LocalDateTime.ofInstant(Instant.now(), ZoneOffset.UTC));
            ps.setString(2, filename);
            ps.setLong(3, bytes);
            ps.setString(4, sha256);
            ps.setString(5, via);
            ps.executeUpdate();
            log.info("[DB ImportExport] Provenance recorded: file={} via={}", filename, via);
        } catch (SQLException e) {
            log.warn("[DB ImportExport] Could not record provenance: {}", e.getMessage());
        }
    }

    private Map<String, Object> readRefreshProvenance() {
        String sql = """
                SELECT imported_at, source_filename, source_bytes, source_sha256, imported_via
                FROM rodieja_db_refresh WHERE id = 1
                """;
        try (Connection c = dataSource.getConnection();
             PreparedStatement ps = c.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            if (!rs.next()) {
                return null;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            // DATETIME is written as UTC wall (pipeline + UI). Do not use getTimestamp().toInstant()
            // — that applies the JVM default zone and shifts CR/Guatemala by +6h.
            LocalDateTime at = rs.getObject("imported_at", LocalDateTime.class);
            row.put("importedAt", at != null ? at.toInstant(ZoneOffset.UTC).toString() : null);
            row.put("sourceFilename", rs.getString("source_filename"));
            long bytes = rs.getLong("source_bytes");
            row.put("sourceBytes", rs.wasNull() ? null : bytes);
            row.put("sourceSha256", rs.getString("source_sha256"));
            row.put("importedVia", rs.getString("imported_via"));
            return row;
        } catch (SQLException e) {
            log.debug("[DB ImportExport] No provenance yet: {}", e.getMessage());
            return null;
        }
    }

    private static String sha256Hex(byte[] bytes) {
        try {
            byte[] dig = MessageDigest.getInstance("SHA-256").digest(bytes);
            return HexFormat.of().formatHex(dig);
        } catch (NoSuchAlgorithmException e) {
            return null;
        }
    }

    private Map<String, Object> fileInfo(Path path) {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("path", path.toString());
        info.put("exists", Files.isRegularFile(path));
        try {
            if (Files.isRegularFile(path)) {
                info.put("bytes", Files.size(path));
                info.put("modified", Files.getLastModifiedTime(path).toString());
            }
        } catch (IOException ignored) {
            // leave partial info
        }
        return info;
    }
}
