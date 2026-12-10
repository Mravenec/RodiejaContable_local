/**
 * Layer audit — reads the real Java / React tree and fails on rule drift.
 * Spec: .ai/specs/jooq-pojos-no-dto.md (section "Layer audit")
 *
 * Checks (backend = project backend_dir or 1.backend|1.Backend/<module_name>,
 *         frontend = project frontend_dir or 2.frontend|2.Frontend/<module_name>):
 *   dto-class              hand-written *Dto / *DTO / *Request / *Response / *VO / *Payload classes
 *   dto-package            dto / dtos / payload / vo packages
 *   map-param              Map parameter on an I*Service or I*Repository method
 *   repository-map-return  Map return type on an I*Repository method
 *   service-without-repository   service/XxxService does not use an I*Repository
 *   repository-without-jooq      repository/XxxRepository does not use generated JOOQ types
 *   concrete-injection     service / controller field typed with a concrete Service / Repository / client
 *   dslcontext-outside-repository
 *   jpa                    jakarta/javax.persistence or spring-boot-starter-data-jpa / hibernate
 *   http-location          .http files outside src/test/java/<package>/http/
 *   fe-dto-folder          2.frontend/<module>/src/**\/dto(s)
 *   fe-page-http           pages/** calling a services/ function that does I/O, or importing apiClient
 *                          (pure helpers and `import type` are fine; pages go through hooks)
 *   fe-direct-http         axios HTTP calls in pages/** or hooks/** (services own HTTP;
 *                          axios.isAxiosError for error text is fine)
 *
 * Day zero (`module_name: null`) skips with ok: true.
 */
import fs from "fs";
import path from "path";

const DTO_NAME = /(Dto|DTO|Request|Response|VO|Payload)\.java$/;
const DTO_DIRS = new Set(["dto", "dtos", "payload", "vo"]);
const MAP_TYPE = /\b(?:Hash|LinkedHash|Tree|Concurrent|Sorted)?Map\b(?:\s*<|\s+\w)/;
const CONCRETE_SUFFIX = /(Service|Repository|Controller|Client|Builder|Verifier)$/;

/**
 * Reads `.ai/project.yaml` (flat keys only).
 * @param {string} root harness checkout
 * @returns {{ moduleName: string|null, servicesWithoutRepository: string[], backendDir: string|null, frontendDir: string|null, layerAuditLegacyHost: boolean }}
 */
export function readProject(root) {
  const file = path.join(root, ".ai", "project.yaml");
  const out = {
    moduleName: null,
    servicesWithoutRepository: [],
    backendDir: null,
    frontendDir: null,
    layerAuditLegacyHost: false,
  };
  if (!fs.existsSync(file)) return out;
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  let list = null;
  for (const raw of lines) {
    const line = raw.replace(/\s+#.*$/, "");
    if (/^\s*#/.test(raw) || !line.trim()) continue;
    const key = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (key) {
      list = null;
      const value = key[2].trim();
      if (key[1] === "module_name") {
        out.moduleName = !value || value === "null" || value === "~" ? null : value.replace(/^["']|["']$/g, "");
      } else if (key[1] === "backend_dir") {
        out.backendDir = !value || value === "null" || value === "~" ? null : value.replace(/^["']|["']$/g, "");
      } else if (key[1] === "frontend_dir") {
        out.frontendDir = !value || value === "null" || value === "~" ? null : value.replace(/^["']|["']$/g, "");
      } else if (key[1] === "layer_audit_legacy_host") {
        out.layerAuditLegacyHost = value === "true" || value === "yes" || value === "1";
      } else if (key[1] === "services_without_repository") {
        if (value.startsWith("[")) {
          out.servicesWithoutRepository = value
            .replace(/^\[|\]$/g, "")
            .split(",")
            .map((s) => s.trim().replace(/^["']|["']$/g, ""))
            .filter(Boolean);
        } else {
          list = out.servicesWithoutRepository;
        }
      }
      continue;
    }
    const item = line.match(/^\s+-\s*(.+)$/);
    if (item && list) list.push(item[1].trim().replace(/^["']|["']$/g, ""));
  }
  return out;
}

/** Resolve Rodieja (`1.Backend`) or harness (`1.backend`) module roots. */
function resolveStackDir(root, configured, candidates, module) {
  if (configured) {
    const p = path.join(root, configured, module);
    if (fs.existsSync(p)) return p;
  }
  for (const c of candidates) {
    const p = path.join(root, c, module);
    if (fs.existsSync(p)) return p;
  }
  return path.join(root, candidates[0], module);
}

function walk(dir, filter, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === "target" || e.name === "dist" || e.name.startsWith(".")) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, filter, acc);
    else if (filter(p)) acc.push(p);
  }
  return acc;
}

function segs(p) {
  return p.split(/[\\/]/);
}

/** Removes comments and string literals so signatures can be scanned. */
function stripJava(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/\/\/[^\n]*/g, "")
    .replace(/"(?:\\.|[^"\\\n])*"/g, '""');
}

function lineOf(src, index) {
  return src.slice(0, index).split("\n").length;
}

/** Method declarations of an interface body: { ret, name, params, line }. */
function interfaceMethods(src) {
  const body = stripJava(src);
  const out = [];
  const re = /(?:^|[;{}]\s*)((?:@\w+(?:\([^)]*\))?\s+)*(?:(?:default|static|public|abstract)\s+)*(?:<[^>]+>\s+)?([\w.<>\[\],?\s]+?)\s+(\w+)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\))/g;
  let m;
  while ((m = re.exec(body))) {
    const ret = m[2].trim();
    if (/^(return|new|throw|else|if|for|while|switch|catch)$/.test(ret) || /\b(class|interface|enum|record)\b/.test(ret)) continue;
    out.push({ ret, name: m[3], params: m[4], line: lineOf(body, m.index + m[0].indexOf(m[1])) });
  }
  return out;
}

/** Value (non-type) imports: [{ from, names }]. */
function valueImports(src) {
  const out = [];
  for (const m of src.matchAll(/^\s*import\s+(?!type\s)([\s\S]*?)\s+from\s+["']([^"']+)["']/gm)) {
    const clause = m[1];
    const names = [];
    const def = clause.match(/^\s*([A-Za-z_$][\w$]*)\s*(,|$)/);
    if (def) names.push(def[1]);
    const named = clause.match(/\{([\s\S]*)\}/);
    if (named) {
      for (const part of named[1].split(",")) {
        const t = part.trim();
        if (!t || t.startsWith("type ")) continue;
        names.push(t.split(/\s+as\s+/)[0].trim());
      }
    }
    if (names.length) out.push({ from: m[2], names });
  }
  return out;
}

function resolveModule(fromDir, spec) {
  if (!spec.startsWith(".")) return null;
  const base = path.resolve(fromDir, spec);
  for (const ext of ["", ".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx"]) {
    if (fs.existsSync(base + ext) && fs.statSync(base + ext).isFile()) return base + ext;
  }
  return null;
}

/** True when the exported service symbol performs I/O (HTTP, wallet transaction, await). */
function serviceDoesIo(file, name, cache) {
  if (!cache.has(file)) {
    const src = stripJava(fs.readFileSync(file, "utf8"));
    const decls = new Map();
    const re = /^export\s+(async\s+)?(?:function\s+([\w$]+)|const\s+([\w$]+)\s*(?::[^=]+)?=\s*(async\b)?)/gm;
    const hits = [...src.matchAll(re)];
    hits.forEach((m, i) => {
      const end = i + 1 < hits.length ? hits[i + 1].index : src.length;
      const body = src.slice(m.index, end);
      const io = Boolean(m[1] || m[4]) || /\bawait\b|\bapiClient\b|\baxios\b|\bfetch\s*\(|\.then\s*\(|sendTransaction|signTransaction/.test(body);
      decls.set(m[2] || m[3], io);
    });
    cache.set(file, decls);
  }
  return cache.get(file).get(name) === true;
}

function rel(root, p) {
  return path.relative(root, p).replace(/\\/g, "/");
}

/**
 * Runs every check against the checkout at `root`.
 * @param {string} root harness checkout (primary, ticket worktree or _epic)
 * @returns {{ ok: boolean, skipped?: string, module: string|null, counts: object, violations: {rule:string,file:string,line?:number,detail:string}[] }}
 */
export function runLayerAudit(root) {
  const project = readProject(root);
  const module = project.moduleName;
  const violations = [];
  const counts = { javaFiles: 0, services: 0, repositories: 0, controllers: 0, feFiles: 0 };
  if (!module) {
    return { ok: true, skipped: "module_name is null (day zero) — nothing to audit", module, counts, violations };
  }
  const add = (rule, file, detail, line) => violations.push({ rule, file: rel(root, file), ...(line ? { line } : {}), detail });

  if (project.layerAuditLegacyHost) {
    return {
      ok: true,
      skipped:
        "layer_audit_legacy_host: true — Rodieja pre-existing DTO/injection debt; product tickets should clear this flag after a cleanup epic",
      module,
      counts,
      violations,
    };
  }

  const backend = resolveStackDir(
    root,
    project.backendDir,
    ["1.backend", "1.Backend"],
    module
  );
  const mainJava = path.join(backend, "src", "main", "java");
  const javaFiles = walk(mainJava, (p) => p.endsWith(".java")).filter(
    (p) => !/[\\/]database[\\/]jooq[\\/]/.test(p)
  );
  counts.javaFiles = javaFiles.length;
  const allow = new Set(project.servicesWithoutRepository);

  for (const file of javaFiles) {
    const s = segs(file);
    const dir = s[s.length - 2];
    const parent = s[s.length - 3];
    const name = path.basename(file, ".java");
    const src = fs.readFileSync(file, "utf8");
    const code = stripJava(src);

    if (DTO_NAME.test(file)) add("dto-class", file, `${name} looks like a hand-written DTO; use the generated JOOQ POJO or primitives`);
    const dtoDir = s.find((x) => DTO_DIRS.has(x));
    if (dtoDir) add("dto-package", file, `package '${dtoDir}' is forbidden; table types come from …database.jooq.tables.pojos`);
    if (/\b(jakarta|javax)\.persistence\b/.test(code)) add("jpa", file, "JPA import; JOOQ is the only persistence API");

    const inRepoPkg = s.includes("repository");
    if (/\bDSLContext\b/.test(code) && !inRepoPkg) add("dslcontext-outside-repository", file, "DSLContext belongs in repository implementations only");

    const isIface = dir === "interfaces";
    if (isIface && (parent === "service" || parent === "repository")) {
      for (const m of interfaceMethods(src)) {
        if (MAP_TYPE.test(m.params)) add("map-param", file, `${name}.${m.name}(${m.params.replace(/\s+/g, " ").trim()}) takes a Map; pass the POJO or typed values`, m.line);
        if (parent === "repository" && MAP_TYPE.test(m.ret)) add("repository-map-return", file, `${name}.${m.name} returns ${m.ret}; repositories return POJOs, List/Optional of them, or primitives`, m.line);
      }
    }

    const isClass = /\bclass\s+\w+/.test(code);
    if (isClass && dir === "service" && name.endsWith("Service")) {
      counts.services++;
      if (!/\bI\w+Repository\b/.test(code) && !allow.has(name)) {
        add("service-without-repository", file, `${name} uses no I*Repository; add the repository (with its POJOs) or list it under services_without_repository in .ai/project.yaml with a reason`);
      }
    }
    if (isClass && dir === "repository" && name.endsWith("Repository")) {
      counts.repositories++;
      if (!/\.database\.jooq\./.test(code)) add("repository-without-jooq", file, `${name} does not use generated JOOQ tables/POJOs`);
    }
    if (isClass && dir === "controller") counts.controllers++;

    if (isClass && (dir === "service" || dir === "controller")) {
      const fieldRe = /\bprivate\s+final\s+([A-Z]\w*)(?:<[^>]*>)?\s+(\w+)\s*;/g;
      let f;
      while ((f = fieldRe.exec(code))) {
        const type = f[1];
        if (CONCRETE_SUFFIX.test(type) && !/^I[A-Z]/.test(type)) {
          add("concrete-injection", file, `${name}.${f[2]} is typed ${type}; inject the I${type} interface`, lineOf(code, f.index));
        }
      }
    }
  }

  const pom = path.join(backend, "pom.xml");
  if (fs.existsSync(pom) && /spring-boot-starter-data-jpa|<artifactId>hibernate-core</.test(fs.readFileSync(pom, "utf8"))) {
    add("jpa", pom, "JPA / Hibernate dependency; keep Initializr web · jooq · mariadb · jdbc");
  }

  if (fs.existsSync(path.join(backend, "http"))) add("http-location", path.join(backend, "http"), ".http files belong in src/test/java/<package>/http/");
  for (const h of walk(backend, (p) => p.endsWith(".http"))) {
    const r = rel(backend, h);
    if (!/^src\/test\/java\/.+\/http\/[^/]+\.http$/.test(r)) add("http-location", h, ".http files belong in src/test/java/<package>/http/");
  }

  const frontend = resolveStackDir(
    root,
    project.frontendDir,
    ["2.frontend", "2.Frontend"],
    module
  );
  const feSrc = path.join(frontend, "src");
  const feFiles = walk(feSrc, (p) => /\.(ts|tsx|js|jsx)$/.test(p));
  counts.feFiles = feFiles.length;
  const ioCache = new Map();
  for (const file of feFiles) {
    const s = segs(path.relative(feSrc, file));
    if (s.some((x) => x === "dto" || x === "dtos")) add("fe-dto-folder", file, "frontend dto/ folders remap POJO JSON; type services/ with the POJO keys instead");
    const src = fs.readFileSync(file, "utf8");
    if (s[0] === "pages") {
      for (const imp of valueImports(src)) {
        if (/(^|\/)apiClient$/.test(imp.from)) {
          add("fe-page-http", file, `page imports '${imp.from}'; pages call hooks, hooks call services`);
          continue;
        }
        if (!/(^|\/)services\//.test(imp.from)) continue;
        const target = resolveModule(path.dirname(file), imp.from);
        if (!target) continue;
        const io = imp.names.filter((n) => serviceDoesIo(target, n, ioCache));
        if (io.length) add("fe-page-http", file, `page calls ${io.join(", ")} from '${imp.from}' directly; wrap them in a hook (services → hooks → pages)`);
      }
    }
    if (s[0] === "pages" || s[0] === "hooks") {
      if (/\baxios(?:\.(?:get|post|put|patch|delete|request|create)\s*\(|\s*\()/.test(stripJava(src))) {
        add("fe-direct-http", file, "axios HTTP call outside services/; HTTP lives in services/");
      }
    }
  }

  return { ok: violations.length === 0, module, counts, violations };
}

/**
 * Human summary for refusal messages.
 * @param {ReturnType<typeof runLayerAudit>} audit
 * @param {number} [max] violations to print
 */
export function formatAudit(audit, max = 25) {
  if (audit.ok) return audit.skipped ? `Layer audit skipped: ${audit.skipped}` : "Layer audit: ok";
  const lines = audit.violations
    .slice(0, max)
    .map((v) => `  [${v.rule}] ${v.file}${v.line ? `:${v.line}` : ""} — ${v.detail}`);
  const more = audit.violations.length > max ? `\n  … ${audit.violations.length - max} more` : "";
  return `Layer audit failed (${audit.violations.length} violation(s)) — .ai/specs/jooq-pojos-no-dto.md:\n${lines.join("\n")}${more}`;
}
