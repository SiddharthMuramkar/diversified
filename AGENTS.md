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
