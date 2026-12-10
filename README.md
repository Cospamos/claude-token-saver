# claude-token-saver

A Claude Code mod and a set of `CLAUDE.md` rules that cut wasted tokens.

## What it does

| Feature | How it saves |
|---|---|
| Automatic effort | The model estimates each task and picks `low` to `xhigh` (never `max`), and tells you |
| Usage awareness | Each prompt carries context %, session cost and rate limits |
| Compact and clear | The model frees context itself and keeps a short memory of the chat |
| Memory on `/clear` | Your own `/clear` saves a summary first and hands it to the next prompt |
| Expired cache warning | Holds a prompt back once, before you pay to re-read the whole chat |
| Plugin toggling | The model enables plugins when needed and disables them after |
| Output trimming | Bash output over 200 lines or 12000 characters goes to a file; the model sees head, error lines and tail |
| Connection hiding | The model hides tools of MCP connections it does not need and restores them later |
| Calibration | The first message of a chat triggers a check of plugins and connections |
| Answer length | Short answers by default, adjustable |
| Rules | Fewer logs and screenshots, no vague tasks, project graphs instead of file search, cheap subagents on Opus |

## Install

Needs Claude Code 2.1.340 or newer.

1. Install the mod, inside Claude Code:
   ```
   /plugin install auto-effort --marketplace Cospamos/claude-token-saver
   ```
2. Copy the sections you want from [`rules.md`](rules.md) into `~/.claude/CLAUDE.md`. The mod gives the model the tools, the rules tell it when to use them.
3. For project graphs, install [graphify](https://pypi.org/project/graphifyy/) (note the two "y"):
   ```
   pipx install graphifyy
   graphify install
   ```
4. Restart Claude Code. When first asked about `set_effort`, `reset_context` or `toggle_plugin`, allow them permanently. Do the same for `toggle_connection` and `claude plugin list`.

Or let Claude do it: clone this repository, start `claude` inside and say `Do TASK.md`.

## Commands

| Command | Effect |
|---|---|
| `/cache-warn` | Show the current threshold |
| `/cache-warn 50` | Warn about an expired cache once 50% of a limit is used (default 30) |
| `/cache-warn off` | Turn the warning off |
| `/vague off` | Stop refusing vague tasks |
| `/vague on` | Refuse them again (default) |
| `/brief min` / `short` / `full` | Answer detail level (default `short`) |
| `/calibrate` | Run calibration with the next message |
| `/calibrate off` / `on` | Turn automatic calibration off or on (default on) |

## Good to know

- Hiding a connection only removes its tools from the model; the connection and its instructions stay, so the saving is small.
- Trimmed output is saved to `/tmp`, so trimming expects Linux or macOS.
- Changing effort ends the turn and the mod sends a short "continue" message. This is expected: the new level only applies from a new message.
- `/clear` takes a few seconds longer and spends a few tokens on the summary.
- Memory keeps up to 40 short lines per folder. Details are lost, use `/resume` to get the old chat back.
- Subagents save money only because Haiku is cheaper. They use more tokens, not fewer.
- The savings have not been benchmarked. Compare `/cost` on your own tasks.

## Status

Early version, tested on Linux in non-interactive mode. Not yet verified in an interactive terminal:

- compaction started by the mod;
- enabling a plugin and reloading it mid-task;
- restoring a hidden connection mid-task;
- restoring your text to the input box after a cache warning.

Issues and reports are welcome.

## License

[MIT](LICENSE)
