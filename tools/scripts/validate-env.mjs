import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const WORKSPACE_ROOT = path.resolve(__dirname, '../..');

const PLACEHOLDER_RE = /^(your_|<[^>]+>|pub-your-id|change_me|replace_me)/i;

/**
 * Loads root `.env` without overwriting explicit process env vars or `NODE_ENV`.
 */
export function loadRootEnv(rootDir = WORKSPACE_ROOT) {
  const envPath = path.join(rootDir, '.env');
  const fileExists = fs.existsSync(envPath);
  if (fileExists) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      if (!key || key === 'NODE_ENV' || key in process.env) continue;
      let value = line.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  }
  return { envPath, fileExists };
}

function isUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidMongoUri(value) {
  return /^mongodb(\+srv)?:\/\/.+/.test(value);
}

function isPort(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 65535;
}

const APP_RULES = {
  api: () => {
    const isProdAi = process.env.ENVIRONMENT === 'production';
    return [
      { key: 'PORT', check: isPort, hint: 'valid TCP port (1-65535)' },
      { key: 'CORS_ORIGIN' },
      { key: 'FRONTEND_URL', check: isUrl, hint: 'valid http(s) URL' },
      { key: 'MONGODB_URI', check: isValidMongoUri, hint: 'valid mongodb:// or mongodb+srv:// URI' },
      { key: 'BETTER_AUTH_SECRET', minLen: 16 },
      { key: 'BETTER_AUTH_URL', check: isUrl, hint: 'valid http(s) URL' },
      { key: 'GOOGLE_CLIENT_ID' },
      { key: 'GOOGLE_CLIENT_SECRET' },
      { key: 'SMTP_HOST' },
      { key: 'SMTP_PORT', check: isPort, hint: 'valid TCP port (1-65535)' },
      { key: 'SMTP_USER' },
      { key: 'SMTP_PASS' },
      { key: 'ENVIRONMENT' },
      { key: 'VECTOR_STORE' },
      { key: 'CHROMA_URL', check: isUrl, hint: 'valid http(s) URL' },
      {
        key: isProdAi
          ? 'GROQ_CHATAPI_PRODUCTION_API_KEY'
          : 'GROQ_CHATAPI_DEVELOPMENT_API_KEY',
      },
      {
        key: isProdAi
          ? 'GEMINI_CHATAPI_PRODUCTION_API_KEY'
          : 'GEMINI_CHATAPI_DEVELOPMENT_API_KEY',
      },
    ];
  },
  cms: () => [
    { key: 'DATABASE_URI', check: isValidMongoUri, hint: 'valid mongodb:// or mongodb+srv:// URI' },
    { key: 'PAYLOAD_SECRET', minLen: 16 },
    { key: 'CORS_ORIGIN' },
    { key: 'CLOUDFLARE_R2_ACCOUNT_ID' },
    { key: 'CLOUDFLARE_R2_ENDPOINT', check: isUrl, hint: 'valid https:// R2 S3 endpoint URL' },
    { key: 'CLOUDFLARE_R2_ACCESS_KEY_ID' },
    { key: 'CLOUDFLARE_R2_SECRET_ACCESS_KEY' },
    { key: 'CLOUDFLARE_R2_BUCKET_NAME' },
    { key: 'CLOUDFLARE_R2_PUBLIC_URL', check: isUrl, hint: 'valid http(s) URL' },
  ],
  admin: () => [
    { key: 'VITE_API_URL', check: isUrl, hint: 'valid http(s) URL' },
    { key: 'VITE_CMS_URL', check: isUrl, hint: 'valid http(s) URL' },
    { key: 'VITE_GOOGLE_CLIENT_ID' },
  ],
  web: () => [
    { key: 'NEXT_PUBLIC_API_URL', check: isUrl, hint: 'valid http(s) URL' },
    { key: 'NEXT_PUBLIC_CMS_URL', check: isUrl, hint: 'valid http(s) URL' },
    { key: 'NEXT_PUBLIC_BASE_URL', check: isUrl, hint: 'valid http(s) URL' },
    { key: 'NEXT_PUBLIC_GOOGLE_CLIENT_ID' },
    { key: 'CLOUDFLARE_R2_PUBLIC_URL', check: isUrl, hint: 'valid http(s) URL' },
  ],
};

/**
 * Validates required environment variables for one app (`api`, `cms`, `admin`, `web`)
 * or `'all'`. Throws / exits non-zero immediately with actionable diagnostics on failure.
 */
export function validateAppEnv(target = 'all', { exitOnError = true } = {}) {
  const { envPath, fileExists } = loadRootEnv(WORKSPACE_ROOT);
  const targets =
    target === 'all' ? Object.keys(APP_RULES) : [target];

  const failures = [];

  for (const appName of targets) {
    const ruleBuilder = APP_RULES[appName];
    if (!ruleBuilder) {
      failures.push(`[${appName}] Unknown app target "${appName}".`);
      continue;
    }

    for (const rule of ruleBuilder()) {
      const raw = process.env[rule.key];
      const val = typeof raw === 'string' ? raw.trim() : '';

      if (!val) {
        failures.push(`[${appName}] Missing or empty required variable: ${rule.key}`);
        continue;
      }
      if (PLACEHOLDER_RE.test(val) || val.includes('_here')) {
        failures.push(`[${appName}] Placeholder value detected for ${rule.key} — replace with real value.`);
        continue;
      }
      if (rule.minLen && val.length < rule.minLen) {
        failures.push(`[${appName}] ${rule.key} must be at least ${rule.minLen} characters.`);
        continue;
      }
      if (rule.check && !rule.check(val)) {
        failures.push(`[${appName}] Invalid format for ${rule.key} (expected ${rule.hint}).`);
      }
    }
  }

  if (failures.length > 0) {
    const header = `\n❌ Environment validation failed for [${target}]. Server startup aborted.`;
    const envNote = fileExists
      ? `Checked root env file: ${envPath}`
      : `Root .env file not found at: ${envPath} (copy .env.example to .env)`;
    const msg = `${header}\n${envNote}\n\n${failures.map((f) => `  • ${f}`).join('\n')}\n`;
    if (exitOnError) {
      console.error(msg);
      process.exit(1);
    }
    throw new Error(msg);
  }

  return true;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const appFlagIdx = process.argv.indexOf('--app');
  const hasAll = process.argv.includes('--all');
  const target = hasAll
    ? 'all'
    : appFlagIdx !== -1 && process.argv[appFlagIdx + 1]
      ? process.argv[appFlagIdx + 1]
      : 'all';

  validateAppEnv(target, { exitOnError: true });
  console.log(`✅ Environment validated for [${target}]`);
}
