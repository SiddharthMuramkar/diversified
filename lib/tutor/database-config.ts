import type { PoolConfig } from 'pg';

/** The app and corpus seed share the same connection policy. */
export function tutorDatabasePoolConfig(env: Readonly<Record<string, string | undefined>> = process.env): PoolConfig {
  const connectionString = env.DATABASE_URL;
  if (!connectionString?.trim()) throw new Error('DATABASE_URL is not configured.');

  const ca = env.DATABASE_TLS_CA;
  const cert = env.DATABASE_TLS_CERT;
  const key = env.DATABASE_TLS_KEY;
  if (!ca && !cert && !key) return { connectionString, max: 5 };
  if (!ca?.trim() || !cert?.trim() || !key?.trim()) {
    throw new Error('DATABASE_TLS_CA, DATABASE_TLS_CERT and DATABASE_TLS_KEY must all be set.');
  }

  // node-postgres merges parsed URL settings over explicit client options.
  // Do not allow URL settings to replace the verified TLS context.
  let url: URL;
  try {
    url = new URL(connectionString);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || decodeURIComponent(url.hostname).includes('/')) {
      throw new Error('Invalid PostgreSQL URL.');
    }
  } catch {
    throw new Error('DATABASE_URL must be a PostgreSQL URL with a TCP host for mutual TLS.');
  }
  const params = [...url.searchParams.keys()];
  if (params.some((name) => /^(ssl|uselibpqcompat$)/i.test(name))) {
    throw new Error('DATABASE_URL must not contain SSL URL parameters when mutual TLS is configured.');
  }
  if (params.some((name) => /^(host|hostaddr)$/i.test(name))) {
    throw new Error('DATABASE_URL must not override its TCP host when mutual TLS is configured.');
  }

  return {
    connectionString,
    max: 5,
    ssl: { ca, cert, key, rejectUnauthorized: true, minVersion: 'TLSv1.2' },
  };
}
