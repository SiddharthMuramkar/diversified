import assert from 'node:assert/strict';
import test from 'node:test';
import { tutorDatabasePoolConfig } from '../lib/tutor/database-config';

const DATABASE_URL = 'postgresql://tutor:fixture@db.example.test:5432/diversify';
const tls = {
  DATABASE_TLS_CA: 'fixture-ca-pem',
  DATABASE_TLS_CERT: 'fixture-client-certificate-pem',
  DATABASE_TLS_KEY: 'fixture-client-private-key-pem',
};

test('local and existing hosted Postgres URLs remain usable without a custom TLS trio', () => {
  const local = 'postgres://diversify:fixture@127.0.0.1:5432/diversify';
  const hosted = `${DATABASE_URL}?sslmode=verify-full`;
  assert.deepEqual(tutorDatabasePoolConfig({ DATABASE_URL: local, DATABASE_TLS_CA: '', DATABASE_TLS_CERT: '', DATABASE_TLS_KEY: '' }), { connectionString: local, max: 5 });
  assert.deepEqual(tutorDatabasePoolConfig({ DATABASE_URL: hosted }), { connectionString: hosted, max: 5 });
  assert.throws(() => tutorDatabasePoolConfig({}), /DATABASE_URL is not configured/);
});

test('a self-hosted Tutor DB config requires verified TLS with its dedicated CA and client certificate', () => {
  assert.deepEqual(tutorDatabasePoolConfig({ DATABASE_URL, ...tls }).ssl, {
    ca: tls.DATABASE_TLS_CA,
    cert: tls.DATABASE_TLS_CERT,
    key: tls.DATABASE_TLS_KEY,
    rejectUnauthorized: true,
    minVersion: 'TLSv1.2',
  });
});

test('a partial or blank TLS credential trio fails closed', () => {
  for (const invalid of [
    { DATABASE_TLS_CA: tls.DATABASE_TLS_CA },
    { DATABASE_TLS_CA: tls.DATABASE_TLS_CA, DATABASE_TLS_CERT: tls.DATABASE_TLS_CERT },
    { ...tls, DATABASE_TLS_KEY: ' ' },
  ]) {
    assert.throws(() => tutorDatabasePoolConfig({ DATABASE_URL, ...invalid }), /DATABASE_TLS_CA, DATABASE_TLS_CERT and DATABASE_TLS_KEY must all be set/);
  }
});

test('TLS settings embedded in the connection string cannot override the dedicated CA or disable verification', () => {
  for (const query of [
    'ssl=no-verify', 'sslmode=disable', 'sslmode=verify-full', 'sslrootcert=/tmp/other.pem',
    'sslcert=/tmp/other.pem', 'sslkey=/tmp/other.pem', 'sslnegotiation=direct',
    'uselibpqcompat=true', '%73slmode=disable',
  ]) {
    assert.throws(() => tutorDatabasePoolConfig({ DATABASE_URL: `${DATABASE_URL}?${query}`, ...tls }), /SSL URL parameters/);
  }
});

test('mutual TLS requires an explicit TCP host for certificate identity verification', () => {
  for (const invalidUrl of [
    'not-a-valid-url-fixture-secret', 'https://db.example.test/diversify',
    'postgresql:///diversify', 'postgresql://%2Fvar%2Flib%2Fpostgresql/diversify',
    `${DATABASE_URL}?host=%2Fvar%2Frun`, `${DATABASE_URL}?hostaddr=127.0.0.1`,
  ]) {
    assert.throws(() => tutorDatabasePoolConfig({ DATABASE_URL: invalidUrl, ...tls }), (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.ok(!error.message.includes(invalidUrl), 'configuration errors must not disclose the connection URL');
      return true;
    });
  }
});
