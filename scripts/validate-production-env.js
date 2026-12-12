#!/usr/bin/env node
/**
 * HotelOS Production Environment Validator
 *
 * Fails fast when required production env values are missing, still set to
 * example/placeholder values, or point at localhost. Intended to be called:
 *
 *   - from the backend at startup when NODE_ENV=production
 *   - from scripts/deploy/deploy.js before building a production release
 *   - directly from a terminal: node scripts/validate-production-env.js
 *
 * The module has no import side effects; the CLI block only runs when this file
 * is executed directly.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "..");

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Minimal .env parser — enough for KEY=VALUE, comments and quoted values. */
export function parseEnvFile(content) {
  const result = {};
  for (const rawLine of String(content).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

export function loadEnvFile(filePath) {
  if (!filePath) return null;
  const resolved = path.isAbsolute(filePath)
    ? filePath
    : path.resolve(REPO_ROOT, filePath);
  if (!fs.existsSync(resolved)) return null;
  return parseEnvFile(fs.readFileSync(resolved, "utf8"));
}

const PLACEHOLDER_PATTERNS = [
  /^your[_-]/i,
  /^replace[_-]?/i,
  /^change[_-]?me$/i,
  /^xxx+$/i,
  /^<.*>$/,
  /^example\./i,
  /placeholder/i,
  /^todo$/i,
  /^none$/i,
];

export function isPlaceholder(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return true;
  }
  const v = String(value).trim();
  return PLACEHOLDER_PATTERNS.some((re) => re.test(v));
}

const LOCAL_HOSTS = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1)$/i;

export function isHttpsPublicUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  if (value.includes("*")) return false;
  // Unreplaced template placeholders must never count as configured values.
  if (/[<>]/.test(value) || /base[_-]?domain/i.test(value)) return false;
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  if (LOCAL_HOSTS.test(url.hostname)) return false;
  return true;
}

export function isExplicitOriginList(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  if (value.trim() === "*") return false;
  const origins = value
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (origins.length === 0) return false;
  return origins.every(
    (origin) =>
      isHttpsPublicUrl(origin) &&
      new URL(origin).pathname.replace(/\/$/, "") === "",
  );
}

// ---------------------------------------------------------------------------
// Validation rules
// ---------------------------------------------------------------------------

const FRONTEND_URL_KEYS = [
  "MARKETING_FRONTEND_URL",
  "SUPER_ADMIN_FRONTEND_URL",
  "SUB_ADMIN_FRONTEND_URL",
  "RECEPTIONIST_FRONTEND_URL",
  "KITCHEN_FRONTEND_URL",
  "GUEST_FRONTEND_URL",
  "SELF_CHECKIN_FRONTEND_URL",
  "TABLE_ORDER_FRONTEND_URL",
];

const R2_KEYS = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET_NAME",
  "R2_PUBLIC_BUCKET_NAME",
];

const FRONTEND_ENV_FILES = [
  { app: "guest", keys: ["VITE_API_URL"] },
  { app: "super-admin", keys: ["VITE_API_URL"] },
  { app: "sub-admin", keys: ["VITE_API_URL"] },
  { app: "receptionist", keys: ["VITE_API_URL", "VITE_FRONTEND_URL"] },
  { app: "kitchen", keys: ["VITE_API_URL"] },
  { app: "self-checkin", keys: ["VITE_API_URL"] },
  { app: "table-order", keys: ["VITE_API_URL"] },
  {
    app: "kiosk",
    keys: ["EXPO_PUBLIC_API_URL", "EXPO_PUBLIC_SOCKET_URL"],
  },
  { app: "marketing", keys: ["API_URL", "NEXT_PUBLIC_API_URL"] },
];

/**
 * Collect all production env errors. Returns an array of human-readable
 * strings (empty means the environment is valid).
 */
export function validateProductionEnv({
  env = process.env,
  envFile = null,
  checkFrontendFiles = true,
} = {}) {
  const errors = [];

  // An explicit env file overrides the ambient process env. This lets a local
  // pre-deploy check validate the exact production env that will be shipped.
  const values = envFile ? loadEnvFile(envFile) : env;
  if (envFile && !values) {
    errors.push(`Env file not found or unreadable: ${envFile}`);
    return errors;
  }
  const get = (key) => values[key] ?? env[key];

  // Core secrets (zod already enforces presence of these at runtime, but the
  // deploy-time check needs its own copy of the rules).
  if (isPlaceholder(get("MONGODB_URI"))) {
    errors.push("MONGODB_URI is required");
  }
  const jwt = get("JWT_SECRET");
  if (isPlaceholder(jwt)) {
    errors.push("JWT_SECRET is required");
  } else if (String(jwt).length < 32) {
    errors.push("JWT_SECRET must be at least 32 characters");
  }
  if (isPlaceholder(get("REDIS_URL"))) {
    errors.push("REDIS_URL is required");
  }

  // PII encryption key must be dedicated and never rotated silently.
  const encKey = get("ENCRYPTION_MASTER_KEY");
  if (isPlaceholder(encKey)) {
    errors.push(
      "ENCRYPTION_MASTER_KEY is required (openssl rand -base64 48; do not reuse JWT_SECRET)",
    );
  } else {
    if (String(encKey).length < 32) {
      errors.push("ENCRYPTION_MASTER_KEY must be at least 32 characters");
    }
    if (encKey === jwt) {
      errors.push("ENCRYPTION_MASTER_KEY must be different from JWT_SECRET");
    }
  }

  // Public API origin — otherwise webhook/capability URLs point at localhost.
  if (!isHttpsPublicUrl(get("PUBLIC_API_URL"))) {
    errors.push(
      "PUBLIC_API_URL must be a public HTTPS origin (no localhost, no wildcard, no trailing slash)",
    );
  }

  // Socket CORS allowlist — reflecting arbitrary origins would let any site
  // open an authenticated socket.
  if (!isExplicitOriginList(get("SOCKET_CORS_ORIGINS"))) {
    errors.push(
      "SOCKET_CORS_ORIGINS must be an explicit comma-separated list of HTTPS origins (no '*', no localhost)",
    );
  }

  // Frontend URLs drive CORS, auth redirects, check-in links and table QR URLs.
  for (const key of FRONTEND_URL_KEYS) {
    if (!isHttpsPublicUrl(get(key))) {
      errors.push(`${key} must be a public HTTPS origin (no localhost)`);
    }
  }

  // Cashfree: live environment + real credentials in production.
  if (get("CASHFREE_ENV") !== "production") {
    errors.push(
      "CASHFREE_ENV must be 'production' for a production deployment",
    );
  }
  for (const key of [
    "CASHFREE_APP_ID",
    "CASHFREE_SECRET_KEY",
    "CASHFREE_WEBHOOK_SECRET",
  ]) {
    if (isPlaceholder(get(key))) {
      errors.push(`${key} is required (live Cashfree credentials)`);
    }
  }
  const cashfreeAppId = String(get("CASHFREE_APP_ID") || "");
  if (cashfreeAppId.toUpperCase().startsWith("TEST")) {
    errors.push(
      "CASHFREE_APP_ID looks like a sandbox/test key — live keys must not start with TEST",
    );
  }
  if (isPlaceholder(get("CASHFREE_API_VERSION"))) {
    errors.push("CASHFREE_API_VERSION is required (e.g. 2026-01-01)");
  }

  // R2: both buckets must be configured in production.
  for (const key of R2_KEYS) {
    if (isPlaceholder(get(key))) {
      errors.push(`${key} is required for Cloudflare R2`);
    }
  }
  if (!isHttpsPublicUrl(get("R2_PUBLIC_BASE_URL"))) {
    errors.push(
      "R2_PUBLIC_BASE_URL must be a public HTTPS origin for marketing videos",
    );
  }

  // Per-app build-time env. Check .env.production files when present; fall
  // back to the ambient env so CI can inject values without writing files.
  if (checkFrontendFiles) {
    for (const { app, keys } of FRONTEND_ENV_FILES) {
      const file = path.join(REPO_ROOT, "apps", app, ".env.production");
      const fileEnv = loadEnvFile(file) || {};
      for (const key of keys) {
        const value = fileEnv[key] ?? env[key];
        if (value === undefined || value === "") {
          errors.push(
            `${app}: ${key} is missing — set it in apps/${app}/.env.production or inject it at build time`,
          );
        } else if (!isHttpsPublicUrl(value)) {
          errors.push(
            `${app}: ${key} must be a public HTTPS origin (no localhost)`,
          );
        }
      }
    }
  }

  return errors;
}

/** Throws a single error containing every problem found. */
export function assertProductionEnv(options = {}) {
  const errors = validateProductionEnv(options);
  if (errors.length === 0) return;
  const detail = errors.map((e) => `  - ${e}`).join("\n");
  throw new Error(`Production environment validation failed:\n${detail}`);
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const args = process.argv.slice(2);
  const envFileArg = args.find((a) => a.startsWith("--env-file="));
  const envFile = envFileArg
    ? path.resolve(envFileArg.slice("--env-file=".length))
    : null;
  const skipFrontend = args.includes("--skip-frontend");

  // A local CLI check is explicitly a production check even if NODE_ENV is not
  // set; the runtime/startup callers guard on NODE_ENV themselves.
  const errors = validateProductionEnv({
    env: process.env,
    envFile,
    checkFrontendFiles: !skipFrontend,
  });

  if (errors.length === 0) {
    console.log("✅ Production environment validation passed");
  } else {
    console.error(
      `❌ Production environment validation failed (${errors.length} issue${errors.length === 1 ? "" : "s"}):`,
    );
    for (const error of errors) console.error(`  - ${error}`);
    process.exit(1);
  }
}
