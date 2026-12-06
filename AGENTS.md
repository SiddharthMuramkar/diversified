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

Create new worktrees inside the primary repository at `.worktrees/<branch>`, using the branch name as the directory name. Keep `.worktrees/` ignored by Git. For example, run `git worktree add -b <branch> .worktrees/<branch>` from the primary checkout.

## Prototype previews on the Mac

When asked to show a prototype, serve it from its worktree on the VPS and use SSH local forwarding so the user can open the interactive preview in their Mac browser.

1. Start or reuse the prototype server bound only to `127.0.0.1` on the VPS. For a standalone HTML prototype, serve only the preview files. Verify that the exact URL returns the intended prototype and leave the server running for review.
2. Give the user a copy-paste command to run in Mac Terminal, using the configured SSH target and actual ports. Honor the Mac port the user requests. Keep machine-specific SSH details out of Git.

   ```sh
   ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:MAC_PORT:127.0.0.1:VPS_PORT VPS_SSH_TARGET
   ```

3. Give the user the clickable Mac URL (`http://127.0.0.1:MAC_PORT/` plus the prototype's path and query, if any). Have them keep the SSH command running while reviewing and press `Ctrl+C` to close the tunnel when done. The user opens the Mac browser; don't claim to have opened it for them.
