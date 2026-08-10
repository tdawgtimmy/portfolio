import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * The Sanity CLI reads .env from this package directory, but the repo keeps a
 * single .env at the root. Import this for its side effect, before anything
 * touches process.env.
 *
 * Real environment variables take precedence, so CI — which sets them directly
 * and ships no .env file — is unaffected.
 */
const rootEnv = fileURLToPath(new URL('../../.env', import.meta.url));

if (existsSync(rootEnv)) {
  const preexisting = { ...process.env };
  process.loadEnvFile(rootEnv);
  for (const [key, value] of Object.entries(preexisting)) {
    if (value !== undefined) process.env[key] = value;
  }
}
