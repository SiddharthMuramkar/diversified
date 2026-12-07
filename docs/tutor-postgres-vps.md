# Self-hosted Tutor PostgreSQL

The production website remains on Vercel. Its PostgreSQL 17/pgvector database
runs in a persistent Docker volume on the maintainer's VPS. No managed database
provider is required. The development Compose file at the repository root is
for local fixtures only; never expose that configuration to the Internet.

## Production connection

The VPS service requires both TLS client-certificate authentication and a
SCRAM password. Its server certificate is signed by a dedicated private CA and
includes the database endpoint address in its subject alternative names.
Vercel uses the following server-only Production secrets:

- `DATABASE_URL` — dedicated runtime role connection URL, without SSL query parameters
- `DATABASE_TLS_CA` — private CA's public certificate PEM
- `DATABASE_TLS_CERT` — runtime role's client certificate PEM
- `DATABASE_TLS_KEY` — runtime role's private key PEM

Keep all three TLS values together. The shared connection policy in
`lib/tutor/database-config.ts` enforces certificate and endpoint identity
verification and at least TLS 1.2. Do not use `sslmode=disable`,
`rejectUnauthorized: false`, or a plaintext database listener.

The public IPv4 endpoint accepts only the dedicated database/runtime role
using its matching certificate and password. Plaintext connections, missing
certificates, mismatched client identities and other database roles are
rejected. The runtime role can read the corpus and update quota tables only;
it cannot seed or modify the corpus, administer the database, or grant roles.
The separate seed role has corpus write access, is restricted to the Docker
host gateway, and has its own certificate and password. It is not deployed to
Vercel.

The VPS configuration and credentials are maintained outside the repository
under `/etc/diversify-postgres/` (root access only). The Docker service uses a
persistent named volume and restarts on reboot. Never copy private keys,
connection URLs, host-specific configuration or passwords into Git or issue
reports.

## Seed and evaluate the corpus

The VPS database has the checked-in migration applied. With a valid OpenAI
API key available to the local shell, use the local seed role to load the
reviewed corpus. Then use the runtime role to run the real-vector evaluation:

```sh
# Run from the repository on the VPS in a privileged maintenance shell.
# The local files already contain the corresponding URL and TLS variables.
source /etc/diversify-postgres/private/seed.env
npm run seed:tutor

source /etc/diversify-postgres/private/app.env
npx tsx scripts/evaluate-lesson1-retrieval.ts
```

Do not activate fixture embeddings in the production corpus. The seed
activates the revision atomically only after all real embeddings are acquired.
See [Tutor live walkthrough](tutor-live.md) for the remaining acceptance checks.

## Operations

- Check service health with `docker compose -f /etc/diversify-postgres/compose.yaml ps`.
  The healthcheck uses the local Unix socket. Runtime TLS must be checked
  separately from the application and from Vercel.
- Back up the persistent data volume regularly using an authenticated local
  `pg_dump`. Retain backups outside the volume and test restoration. Never
  remove the volume when restarting/rebuilding the container.
- Monitor disk space, PostgreSQL logs, connection count and certificate
  expiration. Renew server and client certificates before expiry, update the
  corresponding Vercel secrets and restart/redeploy as appropriate. Keep the
  CA private key offline or root-only; never put it in Vercel.
- Prefer a restricted private network or static egress allowlist if one is
  available. The deployed direct IPv4 endpoint uses mutual TLS and restricted
  roles because Vercel's outbound address is not assumed to be static.
  Do not expand permissions or expose a non-TLS listener for debugging.
