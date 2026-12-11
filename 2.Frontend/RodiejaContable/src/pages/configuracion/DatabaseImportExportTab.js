import React, { useEffect, useState } from 'react';
import { Alert, Button, Modal, Space, Typography, Upload, message, Spin } from 'antd';
import {
  DownloadOutlined,
  UploadOutlined,
  DatabaseOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import useDatabaseImportExport from '../../hooks/useDatabaseImportExport';

const { Title, Paragraph, Text } = Typography;

const WALL_OPTS = {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
};

/** Wall clock in a given IANA zone (Spanish CR-style). */
export function formatWallInZone(isoOrDate, timeZone) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('es-CR', { ...WALL_OPTS, timeZone }).format(d);
}

/** e.g. GMT-6 from shortOffset (fallback GMT±N). */
export function formatGmtOffset(d, timeZone) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'shortOffset',
    }).formatToParts(d);
    const raw = parts.find((p) => p.type === 'timeZoneName')?.value || '';
    if (raw) return raw.replace(/^UTC/, 'GMT');
  } catch {
    /* older engines */
  }
  const plain = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'short',
  }).format(d);
  const m = plain.match(/GMT[+-]\d+/i) || plain.match(/UTC/);
  return m ? m[0].replace(/^UTC$/, 'GMT+0') : 'GMT';
}

/**
 * PREFIX_sistema_vehicular_yyyyMMdd_HHmmss.sql.gz → Date as UTC
 * (export stamp on EC2/JVM is UTC).
 */
export function parseDumpStampUtc(filename) {
  if (!filename) return null;
  const m = String(filename).match(/_(\d{8})_(\d{6})(?:\.sql)?(?:\.gz)?$/i);
  if (!m) return null;
  const ymd = m[1];
  const hms = m[2];
  const iso = `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T${hms.slice(0, 2)}:${hms.slice(2, 4)}:${hms.slice(4, 6)}.000Z`;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Business / import country for Rodieja (not the OS browser IANA). */
export const IMPORT_LOCAL_TIMEZONE = 'America/Costa_Rica';
export const IMPORT_LOCAL_COUNTRY_LABEL = 'Costa Rica';

/**
 * Dual labels for Última importación (Option A + CR business zone):
 * Prefer dump filename UTC stamp; else importedAt ISO.
 * Local line is always America/Costa_Rica (import country), not America/Guatemala from Windows.
 */
export function formatImportedAtDual(iso, filename) {
  const fromFile = parseDumpStampUtc(filename);
  const fromIso = iso ? new Date(iso) : null;
  const d =
    fromFile ||
    (fromIso && !Number.isNaN(fromIso.getTime()) ? fromIso : null);
  if (!d) {
    return iso ? { utcLine: String(iso), localLine: null } : null;
  }
  const utcWall = formatWallInZone(d, 'UTC');
  const localTz = IMPORT_LOCAL_TIMEZONE;
  const localWall = formatWallInZone(d, localTz);
  const gmt = formatGmtOffset(d, localTz);
  return {
    utcLine: `${utcWall} (UTC · stamp del archivo / servidor)`,
    localLine: `${localWall} (${IMPORT_LOCAL_COUNTRY_LABEL} · ${localTz}, ${gmt})`,
  };
}

/** @deprecated use formatImportedAtDual — kept for any old imports/tests */
export function formatImportedAtLocal(iso, filename) {
  const dual = formatImportedAtDual(iso, filename);
  return dual?.localLine || dual?.utcLine || null;
}

/**
 * ADMIN tab: Export/Import portable .sql.gz (ddev-style).
 */
const DatabaseImportExportTab = () => {
  const {
    status,
    loading,
    error,
    lastResult,
    refreshStatus,
    exportDownload,
    importSql,
  } = useDatabaseImportExport();

  const [pendingFile, setPendingFile] = useState(null);

  useEffect(() => {
    refreshStatus().catch(() => {});
  }, [refreshStatus]);

  const onExport = async () => {
    try {
      const name = await exportDownload();
      message.success(`Descargado: ${name}`);
    } catch {
      message.error('Export falló — revisa Docker SistemaPrincipal y logs del backend');
    }
  };

  const requestImport = (file) => {
    setPendingFile(file);
    return false;
  };

  const confirmImport = async () => {
    const file = pendingFile;
    setPendingFile(null);
    if (!file) return;
    try {
      await importSql(file);
      message.success('Import completado — recargando para ver datos idénticos…');
      // Full reload so every screen (vehículos, inventario, finanzas…) hits the restored DB
      window.setTimeout(() => {
        window.location.assign('/');
      }, 600);
    } catch {
      message.error('Import falló');
    }
  };

  const datosLabel = status?.datosSql?.exists
    ? `${status.datosSql.bytes} bytes`
    : 'sin sincronizar';

  const downloadPrefix =
    String(status?.exportPrefix || 'LOCAL').trim().toUpperCase() || 'LOCAL';
  const downloadNameExample = `${downloadPrefix}_sistema_vehicular_yyyyMMdd_HHmmss.sql.gz`;

  const last = status?.lastRefresh;
  const whenDual = formatImportedAtDual(last?.importedAt, last?.sourceFilename);
  const via = last?.importedVia ? `vía ${last.importedVia}` : null;
  const lastImportDescription = !last ? (
    'sin registro aún'
  ) : (
    <div>
      <div>
        <Text code>{last.sourceFilename || '—'}</Text>
      </div>
      {whenDual?.utcLine && (
        <div style={{ marginTop: 4 }}>{whenDual.utcLine}</div>
      )}
      {whenDual?.localLine && (
        <div style={{ marginTop: 2 }}>{whenDual.localLine}</div>
      )}
      {!whenDual && (
        <div style={{ marginTop: 4 }}>{last.importedAt || '—'}</div>
      )}
      {via && <div style={{ marginTop: 4 }}>{via}</div>}
    </div>
  );

  return (
    <div>
      <Title level={4}>
        <DatabaseOutlined /> Base de datos — Import / Export
      </Title>
      <Paragraph type="secondary">
        Exporta un respaldo comprimido (<Text code>.sql.gz</Text>) de la BD local (schema + datos +
        triggers). El archivo se descarga con fecha en el nombre (
        <Text code>{downloadNameExample}</Text>). Importa ese archivo para dejar otra máquina
        idéntica. Tras importar, la app recarga sola para que todas las pantallas muestren los
        datos restaurados.
      </Paragraph>

      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}

      <Spin spinning={loading}>
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Space wrap>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={onExport}
              disabled={loading}
            >
              Exportar
            </Button>
            <Upload
              accept=".sql,.gz,.sql.gz"
              maxCount={1}
              beforeUpload={requestImport}
              showUploadList={false}
              disabled={loading}
            >
              <Button icon={<UploadOutlined />} disabled={loading}>
                Importar
              </Button>
            </Upload>
          </Space>

          <Alert
            type="info"
            showIcon
            message="Última importación"
            description={lastImportDescription}
          />

          {status?.baseDirExists && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Proyecto alineado: {datosLabel}
              {lastResult?.filename ? ` · último export: ${lastResult.filename}` : ''}
              {lastResult?.mensaje ? ` · ${lastResult.mensaje}` : ''}
            </Text>
          )}
        </Space>
      </Spin>

      <Modal
        title={
          <span>
            <ExclamationCircleOutlined style={{ color: '#faad14', marginRight: 8 }} />
            ¿Reemplazar la base de datos local?
          </span>
        }
        open={!!pendingFile}
        onOk={confirmImport}
        onCancel={() => setPendingFile(null)}
        okText="Importar y reemplazar"
        okButtonProps={{ danger: true }}
        cancelText="Cancelar"
        confirmLoading={loading}
      >
        <p>
          Se borrará la BD <Text code>sistema_vehicular</Text> y se cargará:
        </p>
        <p>
          <Text strong>{pendingFile?.name}</Text>
        </p>
        <p>Esta acción no se puede deshacer desde la UI.</p>
      </Modal>
    </div>
  );
};

export default DatabaseImportExportTab;
