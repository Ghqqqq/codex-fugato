# Codex Fugato

Run Claude Code and Gemini workers from Codex. Give each a bounded brief, watch commands and edits, answer a question in the middle of a turn, and return unfinished work to its original session.

| Chair | External workers | Runtime |
| --- | --- | --- |
| [Fugato](https://github.com/Ghqqqq/fugato) in Claude Code | Codex, Gemini | Codex app-server and Antigravity ACP |
| [Anti-Fugato](https://github.com/Ghqqqq/anti-fugato) in Antigravity | Codex, Claude | Codex app-server and Claude print |
| Codex Fugato in Codex | Claude, Gemini | Claude print and Antigravity ACP |

![Fugato Live showing a Claude approval alongside a Codex and a Gemini worker in a simulated MCP Apps host](docs/live.png)

## Install

Use Node.js 18.18 or newer and a Codex CLI with plugin support. The repository includes the runnable plugin and its local marketplace. A clone can be installed without npm dependencies.

```sh
gh repo clone Ghqqqq/codex-fugato
cd codex-fugato
codex plugin marketplace add "$PWD"
codex plugin add codex-fugato@fugato-local
```

Start a new Codex session. For Claude, sign into the local Claude Code CLI and check `claude auth status`. The adapter uses the print-mode options in Claude Code 2.1.354 including `--restricted`. A CLI missing those options must be updated. For Gemini use an authenticated `agy` installation that permits backend-worker use. Check [Fugato's Antigravity guidance](https://github.com/Ghqqqq/fugato/blob/main/docs/antigravity.md) before dispatch. The adapter inherits the local sign-in. Usage is charged to the relevant provider.

Try these in Codex, starting with a read-only assignment.

- “Use Fugato Pair. Ask Claude to trace why this parser accepts empty input. Keep it read-only and cite the controlling lines.”
- “Ask Claude to challenge the current diff. Show the observed evidence and check the findings.”
- “Open a Roundtable. Claude should propose an approach, Gemini should challenge it, and Codex should chair. Hold any worker requiring broader access until authorized.”

## Workflows

| Skill | How the chair runs it |
| --- | --- |
| `fugato-pair` | Keep one executor and its session through delivery and up to two rework rounds. |
| `fugato-duel` | Relay a builder and breaker's exchange, or compare two independent drafts, for up to three rounds. |
| `fugato-ultra` | Cover separate areas with parallel readers, designs, writers and reviewers. Track dependencies and the requested concurrency cap. |
| `fugato-roundtable` | Seat two to six independent participants. Keep openings sealed. Verify a candidate with another member's finding. |
| `fugato-review` | Run an adversarial Claude review of working-tree, branch or commit changes. |
| `fugato-orchestrate` | Choose a workflow, check capabilities, monitor jobs and recover interrupted work. |

Skills guide the chair. The server owns job state, exact session binding, approval resolution, tool evidence and forum rules. `fugato_mode` saves a session preference with `on`, `off` or `status`. The optional UserPromptSubmit hook reminds the chair of a saved mode, a waiting question or an unread report after the user trusts it. Until then Codex stops at "Hooks need review" on every start. Choose "Trust all and continue" once, or "Continue without trusting", which leaves everything except the reminder working. A new plugin version asks again. Concurrency and round limits are chair instructions.

## A worker's lifecycle

```json
{
  "backend": "claude",
  "title": "Inspect parser",
  "role": "scan",
  "prompt": "Trace the empty-input path. Cite file and line. Make no changes.",
  "waitSec": 15
}
```

Pass the object to `fugato_start`. The returned `jobId` is the control handle. The host thread owns the job. The provider's `threadId` is a separate handle for the worker.

| Tool | Operation |
| --- | --- |
| `fugato_models` | Inspect Claude CLI aliases or Gemini's advertised model list. |
| `fugato_start`, `fugato_wait`, `fugato_status` | Dispatch, wait up to 120 seconds, or inspect progress and evidence. Use `includeDetails` for output excerpts and delivery receipts. |
| `fugato_answer` | Send `jobId`, the exact `questionId` and an answer. Action approvals accept the displayed choices or `Deny: <guidance>`. |
| `fugato_steer`, `fugato_continue`, `fugato_cancel` | Queue new guidance, resume a terminal job, or stop an active worker. Check steering delivery before retrying. |
| `fugato_review` | Review an explicit Git target with the Claude read-only profile. |
| `fugato_journal` | Add a goal with a short title, mode and criteria count. Record verdicts with job IDs and close the run with `passed`, `blocked` or `abandoned`. |
| `forum_start`, `forum_read`, `forum_post`, `forum_close` | Assign seats to `claude`, `antigravity` or native `codex`. Bind external jobs with `roundtableRoomId` and `roundtableMember`. Pass the selected post number as `candidate` to require an independent finding before acceptance. |
| `fugato_open_live` | Serve the interactive MCP App to compatible hosts. In a terminal, use structured status or Herdr Link. |

Claude runs with explicit tool lists and a private MCP configuration. Read-only excludes shell and write tools. Workspace-write adds the confined edit/write tools and Claude-managed Bash permissions. These tool profiles do not create an OS sandbox. A permission prompt pauses the job. Only a matching answer unblocks it. No permission bypass flag is supplied. File evidence covers confirmed tool events. Shell side effects still require a diff inspection. Missing exit codes stay unknown.

Gemini uses `backend="antigravity"` with explicitly authorized `sandbox="danger-full-access"`. ACP cannot enforce a Codex sandbox. Native rules and the Fugato path and command checks remain active. Gemini checks for steering at bridge replies and eligible denial recovery. Session reload requires ordered replay support in agy 1.5.15 or later.

## Live and Herdr Link

[Integration contract](docs/herdr.md) covers the per-thread identity, journal, display states and privacy boundaries. The phone displays questions read-only. A separate Herdr Link build with the Codex reader is required. It also shows the hook question, the plugin's skills after `$`, and each dispatch and report in the conversation. The plugin opens no network listener in production.

## Development

```sh
npm ci
npm run verify
npm run test:cli
npm run preview
```

`test:cli` uses the installed Codex and Claude executables with temporary homes, a loopback model fixture and a disposable marketplace. It exercises plugin discovery, print mode, a real bridge call and the returned evidence without paid model requests. The ordinary test suite uses deterministic provider peers. Set `HERDR_LINK_ROOT` to an adapted Herdr Link checkout and use Python 3.14+ to include cross-project reader checks.

The source runtime under `server/` is shared with Anti-Fugato. `npm run sync -- /path/to/anti-fugato` refreshes a development checkout from an explicit source. Build and inspect the diff before publishing. The installable copy under `plugins/codex-fugato` has no sibling checkout dependency. The launcher resolves the exact marketplace name and version from the Codex cache. Keep `fugato-local` as the marketplace ID. When releasing, update both manifests, the lockfile and generated package together.

Apache-2.0. See [LICENSE](LICENSE), [NOTICE](NOTICE) and [Fugato sources](server/fugato/NOTICE).
