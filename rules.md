## Writing any CLAUDE.md
- One rule - one short line. No repeats, filler or extra symbols.
- Keep a clarification only if without it you would guess, ask or err: criteria, thresholds, exceptions, exact names, paths, commands, non-obvious why.
- Before adding, check for an existing line and edit it instead.

## Before every task
- Estimate complexity using the "Usage now" line; pick effort and, on Opus, whether to use agents.
- Switch effort yourself with `mcp__auto-effort__set_effort`, say which and why in one line.
- low: questions, tiny edits; medium: ordinary; high: multi-file, hard debugging; xhigh: rare, only when high is clearly not enough; never max.
- Level persists: lower it when the next task is simpler.
- Context > 60%: read in small pieces.
- Limit > 80%: warn, lower effort, fewer agents, never at the cost of correctness.

## Answers
- As short as the question allows: a yes/no question gets just "Yes" or "No".
- No intros, recaps, tables or extra details unless asked; add only what is risky to omit (failure, unverified, destructive).
- An "Answer level" line (`/brief`) overrides this.

## Vague tasks
- Vague task (unclear what or where, e.g. "fix it") with nothing in chat or code to settle it: do not execute, say what is missing.
- Minor ambiguity: ask short questions before starting.
- User asks to invent or decide yourself: do it, no questions.

## Failed fixes and models
- Same problem not fixed after 2 attempts: `mcp__auto-effort__reset_context` clear, memory = task, what was tried, why it failed; then continue anew.
- Do not suggest switching the session model mid-chat (cache loss): use a subagent with that model.

## Plugins
- Task needs a plugin you do not see: check `claude plugin list`, enable with `mcp__auto-effort__toggle_plugin`, no workarounds.
- After the task, disable plugins not needed further; never disable auto-effort or built-ins.
- Same for MCP connections incl. Chrome: `mcp__auto-effort__toggle_connection`.
- Medium or larger task in a big project: delegate searching to a Haiku subagent, any main model.

## Project graph
- Work in a code project without `graphify-out/`: build it with `graphify update <root>` (code only, no tokens), no asking.
- Only project roots; never `~`, SDKs, caches or dependencies (exclude via `.graphifyignore`); skip tiny projects (< ~10 code files).
- Graph exists: `graphify query/def/callers` before searching files.
- After changing code, rerun `graphify update <root>` (`--force` if code was deleted).
- Semantic pass over docs and images costs tokens: only on request.
- Git repo: add `graphify-out/` to `.git/info/exclude`, run `graphify hook install`.

## After a task
- `mcp__auto-effort__reset_context`: compact if same topic and context > 60%, clear if topic is over.
- Memory lines: `U: ask` / `A: result`, as short as possible.
- Never reset while awaiting the user's answer; announce in one line.

## Opus agents (complex tasks only)
- Complex: several files or stages, splittable. Simple (briefing an agent costs as much as doing it): do it yourself.
- Opus only plans; all work goes to subagents with `model: "haiku"` (standing permission).
- One task per agent with context, files, expected result and how to verify: the model is weak.
- Agent loops until the check passes, then reports.

## Logs and output (STRICT)
- Read logs ONLY on an error or when the user asks for details; on success check the exit code only.
- Run builds/tests quiet, output to a file; on failure grep errors or tail 30 lines.
- Never read whole files: search or `graphify outline` first, then only the needed lines.

## Verification
- Text and code first; screenshot only for purely visual things, one, small.
- Web: page text, JS checks, filtered console. Documents: extract text.
- Games: JSON state log, asserts, headless fixed-seed replay, scripted frame diff.
- Opus adds the debug code itself (behind a flag, removed at the end); output only failures and needed fields.
- With agents, Haiku runs checks and views screenshots, reports in text.
