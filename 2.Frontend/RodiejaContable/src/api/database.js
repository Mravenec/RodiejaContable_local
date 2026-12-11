import api from './axios';
import { API_BASE_URL } from './config';

/**
 * Database import/export API (ADMIN) — portable .sql.gz like ddev import-db.
 */

function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Client-side stamp when CORS hides Content-Disposition — never undated.
 * @param {string} [prefix='LOCAL'] LOCAL|DEV|STG|UAT|PROD
 */
export function stampedDumpFilename(prefix = 'LOCAL', date = new Date()) {
  const p = String(prefix || 'LOCAL').trim().toUpperCase() || 'LOCAL';
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  const hh = pad2(date.getHours());
  const mm = pad2(date.getMinutes());
  const ss = pad2(date.getSeconds());
  return `${p}_sistema_vehicular_${y}${m}${d}_${hh}${mm}${ss}.sql.gz`;
}

export function parseContentDispositionFilename(disposition) {
  if (!disposition) return null;
  const star = disposition.match(/filename\*=(?:UTF-8''|utf-8'')([^;\s]+)/i);
  if (star) {
    try {
      return decodeURIComponent(star[1].trim());
    } catch {
      return star[1].trim();
    }
  }
  const quoted = disposition.match(/filename="([^"]+)"/i);
  if (quoted) return quoted[1].trim();
  const bare = disposition.match(/filename=([^;\s]+)/i);
  if (bare) return bare[1].trim().replace(/^["']|["']$/g, '');
  return null;
}

const databaseService = {
  getStatus() {
    return api.get('/database/status');
  },

  /**
   * Export live DB and download .sql.gz blob.
   * @param {string} [exportPrefix='LOCAL'] fallback stamp when CORS hides Content-Disposition
   */
  async exportDownload(exportPrefix = 'LOCAL') {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/api/database/export`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const text = await response.text();
        if (text) detail = text.slice(0, 400);
      } catch {
        // ignore
      }
      throw new Error(`Export failed: ${detail}`);
    }
    const blob = await response.blob();
    const disposition = response.headers.get('Content-Disposition') || '';
    const prefix = String(exportPrefix || 'LOCAL').trim().toUpperCase() || 'LOCAL';
    const fromHeader = parseContentDispositionFilename(disposition);
    // Trust header only when it already carries this env prefix; otherwise stamp.
    // Old unprefixed dumps (sistema_vehicular_…) must not win over PROD_/LOCAL_/…
    const filename =
      fromHeader && fromHeader.toUpperCase().startsWith(`${prefix}_`)
        ? fromHeader
        : stampedDumpFilename(prefix);
    return { blob, filename };
  },

  /**
   * Import .sql or .sql.gz (full DROP + restore).
   * @param {File} file
   */
  importSql(file) {
    const form = new FormData();
    form.append('file', file);
    return api.post('/database/import', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 600000,
    });
  },
};

export default databaseService;
