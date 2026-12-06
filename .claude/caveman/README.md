# Caveman (vendored)

Project-local copy of [Caveman](https://github.com/JuliusBrussee/caveman) 5.1.0
(upstream commit `e222b8e`), installed next to the ECC harness in `.claude/`.
Licensing: see `LICENSE`, `LICENSE-MIT`, `NOTICE` and `LICENSING.md` in this folder.

## What is installed

| Path | Contents |
|---|---|
| `.claude/skills/` | `caveman`, `ultracave`, `megacave`, `caveman-commit`, `caveman-review`, `caveman-help`, `caveman-stats`, `caveman-compress`, `cavecrew`, `caveman-setup`, `caveman-discover`, `caveman-learn`, `caveman-manage`, `caveman-optimize`, `caveman-explore`, `caveman-evidence-review`, `investigate-first`, `lean-build`, `surgical-patch`, `safe-refactor`, `migration`, `verify-and-stop` |
| `.claude/agents/` | `cavecrew-investigator`, `cavecrew-builder`, `cavecrew-reviewer` |
| `.claude/hooks/caveman/` | SessionStart / SubagentStart / UserPromptSubmit / SessionEnd hooks and the statusline badge script |
| `.claude/settings.json` | Hook entries with ids `*caveman*`, pointing at `$CLAUDE_PROJECT_DIR/.claude/hooks/caveman/` |

The hooks find the mode rulesets in `.claude/skills/<mode>/SKILL.md`
(two levels up from the hook folder). They need `node`; without it they exit 0
and do nothing.

## Usage

- `/caveman`, `/ultracave`, `/megacave` switch mode; "stop caveman" or
  "normal mode" turns it off for the session.
- `/caveman-commit`, `/caveman-review`, `/caveman-stats`, `/caveman-help`.

## Default mode

Caveman starts **on** (`caveman` mode) in every interactive session. To change
that for this repo, add `.caveman.json` at the repo root:

```json
{ "defaultMode": "off" }
```

or set `CAVEMAN_DEFAULT_MODE=off` in the environment.

## Statusline badge (optional)

```json
"statusLine": { "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/.claude/hooks/caveman/caveman-statusline.sh\"" }
```

## Not included

The Go runtime (engine, proxy, MCP, cavemem, shrink), the `caveman` CLI, SDKs,
the browser extension and `/caveman-init` (needs `src/tools/caveman-init.js`).
Install those from upstream if needed.

## Updating

Re-copy `skills/<name>/`, `agents/cavecrew-*.md` and the files in this
folder's hook list from a newer upstream checkout.
