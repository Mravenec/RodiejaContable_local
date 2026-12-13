#!/usr/bin/env node
/**
 * Protected-config tip checker for Deployment workspace checkouts.
 *
 *   node .linear/scripts/verify-env-protected.mjs
 *   node .linear/scripts/verify-env-protected.mjs --env uat
 *   DEPLOYMENT_ROOT=C:\…\RodiejaContable_Deployment node …
 *
 * Exit 0 = all checked envs match expected ports/DB/prefix/CORS markers.
 * Exit 1 = mismatch (wrong tip / overwrite). Missing checkout = skip + warn.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function arg(name, fallback = null) {
  const i = process.argv.indexOf(name);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  return fallback;
}

function findDeploymentRoot() {
  if (process.env.DEPLOYMENT_ROOT) return path.resolve(process.env.DEPLOYMENT_ROOT);
  // .linear/scripts → Local repo → 1. Local → Deployment
  return path.resolve(__dirname, "../../../..");
}

const ENVS = {
  local: {
    label: "Local",
    rootRel: path.join("1. Local", "RodiejaContable_local"),
    port: "8080",
    jdbc: "sistema_vehicular",
    jdbcForbid: /sistema_vehicular_(development|stage|uat)\b/,
    exportPrefix: "LOCAL",
    corsLocalhost: true,
    jooqConfig: true,
  },
  development: {
    label: "Development",
    rootRel: path.join("2. development", "RodiejaContable_development"),
    port: "8084",
    jdbc: "sistema_vehicular_development",
    exportPrefix: "DEV",
    corsLocalhost: true,
    jooqConfig: true,
  },
  stage: {
    label: "Stage",
    rootRel: path.join("3. stage", "RodiejaContable_stage"),
    port: "8085",
    jdbc: "sistema_vehicular_stage",
    exportPrefix: "STG",
    corsLocalhost: true,
    jooqConfig: true,
  },
  uat: {
    label: "UAT",
    rootRel: path.join("4. UAT", "RodiejaContable_UAT"),
    port: "8086",
    jdbc: "sistema_vehicular_uat",
    exportPrefix: "UAT",
    corsLocalhost: true,
    jooqConfig: true,
  },
  production: {
    label: "Production",
    rootRel: path.join("5. Produccion", "RodiejaContable"),
    port: "8081",
    jdbc: "sistema_vehicular",
    jdbcHost: /tu1negocio\.cxikgks2ghni\.us-east-2\.rds\.amazonaws\.com|rds\.amazonaws\.com/,
    exportPrefix: "PROD",
    modeDirect: true,
    corsLocalhost: false,
    jooqConfig: true,
  },
};

function read(file) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

function checkEnv(deploymentRoot, key, spec) {
  const root = path.join(deploymentRoot, spec.rootRel);
  const errors = [];
  const warns = [];

  if (!fs.existsSync(root)) {
    warns.push(`${spec.label}: checkout missing (${spec.rootRel}) — skipped`);
    return { errors, warns, skipped: true };
  }

  const propsPath = path.join(
    root,
    "1.Backend/RodiejaContable/src/main/resources/application.properties"
  );
  const props = read(propsPath);
  if (!props) {
    errors.push(`${spec.label}: missing application.properties`);
    return { errors, warns, skipped: false };
  }

  if (!new RegExp(`server\\.port\\s*=\\s*${spec.port}\\b`).test(props)) {
    errors.push(`${spec.label}: expected server.port=${spec.port}`);
  }
  if (!props.includes(spec.jdbc)) {
    errors.push(`${spec.label}: expected JDBC schema/url containing ${spec.jdbc}`);
  }
  if (spec.jdbcForbid && spec.jdbcForbid.test(props)) {
    errors.push(`${spec.label}: JDBC points at another env schema (forbidden)`);
  }
  if (spec.jdbcHost && !spec.jdbcHost.test(props)) {
    errors.push(`${spec.label}: expected RDS host in JDBC URL`);
  }
  if (
    spec.exportPrefix &&
    !new RegExp(`rodieja\\.db\\.export-prefix\\s*=\\s*${spec.exportPrefix}\\b`).test(
      props
    )
  ) {
    errors.push(
      `${spec.label}: expected rodieja.db.export-prefix=${spec.exportPrefix}`
    );
  }
  if (spec.modeDirect && !/rodieja\.db\.mode\s*=\s*direct\b/.test(props)) {
    errors.push(`${spec.label}: expected rodieja.db.mode=direct`);
  }

  const securityPath = path.join(
    root,
    "1.Backend/RodiejaContable/src/main/java/com/rodiejacontable/rodiejacontable/security/SecurityConfig.java"
  );
  const security = read(securityPath);
  if (!security) {
    errors.push(`${spec.label}: missing SecurityConfig.java`);
  } else if (spec.corsLocalhost) {
    if (!/localhost:300[0-3]/.test(security)) {
      errors.push(
        `${spec.label}: SecurityConfig should allow localhost:3000–3003 CORS`
      );
    }
  } else if (/localhost:300[0-3]/.test(security)) {
    // Prod should not carry local Docker FE origins
    errors.push(
      `${spec.label}: SecurityConfig still allows localhost:300x (Local tip leaked?)`
    );
  }

  const configJs = path.join(
    root,
    "2.Frontend/RodiejaContable/src/api/config.js"
  );
  const fe = read(configJs);
  if (!fe) {
    errors.push(`${spec.label}: missing config.js`);
  } else if (spec.port && !fe.includes(`localhost:${spec.port}`) && key !== "production") {
    errors.push(
      `${spec.label}: config.js should default API to localhost:${spec.port}`
    );
  }

  if (spec.jooqConfig) {
    const jooq = path.join(
      root,
      "1.Backend/RodiejaContable/src/main/java/com/rodiejacontable/rodiejacontable/config/JooqConfig.java"
    );
    if (!fs.existsSync(jooq)) {
      errors.push(`${spec.label}: missing JooqConfig.java (schema render disable)`);
    }
  }

  // Shared-file tip regression: status() must still emit exportPrefix when service exists
  const svc = path.join(
    root,
    "1.Backend/RodiejaContable/src/main/java/com/rodiejacontable/rodiejacontable/service/DatabaseImportExportService.java"
  );
  if (fs.existsSync(svc)) {
    const body = read(svc) || "";
    if (!/exportPrefix/.test(body)) {
      errors.push(
        `${spec.label}: DatabaseImportExportService.java lacks exportPrefix (shared-file tip regression)`
      );
    }
  }

  return { errors, warns, skipped: false };
}

function main() {
  const only = arg("--env", null);
  const deploymentRoot = findDeploymentRoot();
  const keys = only
    ? [String(only).toLowerCase()]
    : Object.keys(ENVS);

  const allErrors = [];
  const allWarns = [];

  for (const key of keys) {
    const spec = ENVS[key];
    if (!spec) {
      console.error(`Unknown --env ${key}. Use: ${Object.keys(ENVS).join(", ")}`);
      process.exit(2);
    }
    const { errors, warns } = checkEnv(deploymentRoot, key, spec);
    allErrors.push(...errors);
    allWarns.push(...warns);
  }

  for (const w of allWarns) console.warn(`warn: ${w}`);
  if (allErrors.length) {
    console.error("verify-env-protected: FAIL");
    for (const e of allErrors) console.error(`  - ${e}`);
    console.error(
      "On conflict keep destination HEAD for protected files (AGENTS.md). See .agents/specs/protected-env-config-check.md"
    );
    process.exit(1);
  }
  console.log(
    `verify-env-protected: OK (${keys.join(", ")}) under ${deploymentRoot}`
  );
}

main();
