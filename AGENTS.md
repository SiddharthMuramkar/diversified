# AGENTS.md

You are operating in the context of a wider project called diversified. This project uses custom instructions, capabilities and data to optimize ChatGPT for a more narrow set of tasks.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues for `SiddharthMuramkar/diversified`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Git worktrees

Use `./scripts/worktree-add <branch> [<start-point>]` from the root of any checkout. It puts linked worktrees at `.worktree/<branch>` under the primary checkout, even when run from a linked checkout. Omit the start point to attach an existing local branch or create a new branch from the current checkout's HEAD.

When using a tool that calls Git directly, set its worktree destination to the same path under the primary checkout. Git ignores `.worktree/`.

## Mac/VPS environment and secrets

- **Default: no local secrets.** The Mac and VPS use independent worktrees. Routine coding, builds, tests, and PRs must work without `.env.local` or real credentials. Use fixtures or mocks, track variable names and placeholders in `.env.example`, and leave other sessions' worktrees and env files alone.
- **Deployed app:** manage variables in Vercel project `diversified`. Store credentials as Secrets scoped to their intended environment; never pull or copy Production secrets to the Mac, VPS, or Preview. Keep social OAuth client secrets in WorkOS. Verify required variable names and scopes before a manual deployment; saved changes do not affect existing deployments.
- **Live integration tests only:** use an approved protected environment with separate Staging credentials. If localhost is required, inject Staging credentials into one process rather than writing or syncing an env file. A generic Vercel Preview does not test canonical-origin sign-in. If credentials are unavailable, continue routine checks and report the blocked live test by variable name and environment only. Never print or commit secret values.

## Show a browser preview

When the user asks to see a prototype or UI running on the VPS, serve it over the private SSH preview tunnel:

1. **On the VPS:** Serve the preview on `127.0.0.1:3108` and keep the server running for review. If the dedicated preview server is already running, add a distinct preview path without replacing other previews. For standalone HTML, serve a directory containing only preview files: `python3 -m http.server 3108 --bind 127.0.0.1 --directory "$preview_dir"`. Keep the listener loopback-only; do not publish a public preview.
2. **Verify on the VPS:** Fetch the exact route with `curl -fsS http://127.0.0.1:3108/<preview-path>/` and confirm it serves the intended preview, not just a successful response. Check that the listener is bound to `127.0.0.1:3108`.
3. **On the user's Mac:** If the tunnel is not already open, give the user this command with their VPS SSH target filled in. They run it on the Mac and keep it open while reviewing:

   ```sh
   ssh -N -o ExitOnForwardFailure=yes \
     -L 127.0.0.1:3108:127.0.0.1:3108 user@vps-host
   ```

   Give the exact browser URL, `http://127.0.0.1:3108/<preview-path>/`, including the verified path and any required query parameters. Keep machine-specific SSH details out of Git. The first address in `-L` is the Mac listener; the second is the VPS listener. Closing SSH stops the forward. A VPS check verifies the server, not the Mac tunnel or browser.
