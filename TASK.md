# Task: set up claude-token-saver

Everything is ready, do not rewrite or invent anything.

1. Copy `auto-effort/` to `~/.claude/skills/auto-effort/`. If it exists, ask the user. Skip if the plugin is already installed from the marketplace.
2. Run `claude plugin validate ~/.claude/skills/auto-effort`, it must pass (warnings are fine).
3. Back up `~/.claude/CLAUDE.md`, then add the sections from `rules.md`. Keep existing sections; ask on conflicts.
4. If `graphify` is missing, install the `graphifyy` package (venv or pipx), then run `graphify install`.
5. Show `claude plugin list` and suggest disabling unused plugins.
6. Tell the user to restart Claude Code.
