import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The Sanity CLI reads .env from this package directory, but the repo keeps a
 * single .env at the root. Import this for its side effect, before anything
 * touches process.env.
 *
 * Real environment variables take precedence, so CI — which sets them directly
 * and ships no .env file — is unaffected.
 *
 * `import.meta.url` is empty under `sanity schema deploy`'s manifest-extraction
 * step, which loads this config through esbuild-register in CommonJS mode —
 * `new URL(..., '')` then throws. Every invocation of the Sanity CLI here runs
 * with cwd already set to this package directory, so fall back to that.
 */
function resolveRootEnv(): string {
  try {
    return fileURLToPath(new URL('../../.env', import.meta.url));
  } catch {
    return path.resolve(process.cwd(), '../../.env');
  }
}

const rootEnv = resolveRootEnv();

if (existsSync(rootEnv)) {
  const preexisting = { ...process.env };
  process.loadEnvFile(rootEnv);
  for (const [key, value] of Object.entries(preexisting)) {
    if (value !== undefined) process.env[key] = value;
  }
}
