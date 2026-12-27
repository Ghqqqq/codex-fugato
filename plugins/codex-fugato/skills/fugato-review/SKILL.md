---
name: fugato-review
description: Run an independent read-only review of uncommitted changes, a branch or a commit with evidence-backed findings.
---

## Review

Resolve the intended target. Use `fugato_review` with `scope` set to `working-tree`, `branch` and `base`, or `commit` and `commit`. The default `auto` prefers a dirty tree. Use `mode="adversarial"` for a skeptical review. Supply `focus` for a targeted concern. Never permit writes to satisfy a review.

Request reproducible failure conditions, severity, file and line, impact and a minimal correction. Verify each finding against the actual diff and surrounding behavior. Check new files separately. Report verified findings first, followed by assumptions, coverage and any checks that could not run. Do not infer a clean bill of health from an empty report.

## Host and dispatch

Codex chairs. The default external backend is `claude` via Claude Code print mode. For authorized Google work use `backend="antigravity"` through `agy acp`. Gemini needs explicit `sandbox="danger-full-access"` because ACP cannot enforce a Codex sandbox. Only select that profile when the user's access requirements allow it. Use Claude for read-only reviews. Codex is the native chair and may take a native seat through a separate authorized subagent. Example seat map: `{"conjecturer":"antigravity","critic":"codex","improver":"claude"}`.

- Use `fugato_mode(action="status")` for a saved preference. Apply `on` or `off` only when requested. Keep one-shot choices local to the task. Persist `mode` and any requested Ultra depth and worker limit or Duel rounds with `action="on"`. Control-only requests start no work.
- Record `fugato_journal(action="add", type="goal", title=shortGoal, criteria=count, body=numberedChecks)`. Use short non-sensitive labels for the journal and every job's `title`. Herdr and the phone display these labels.
- Call `fugato_start` with `backend`, absolute `cwd`, `title`, `role` and a self-contained `prompt`. Workers receive their own brief, not the chair's chat. Include context, ownership, exclusions and verifiable checks. Use `scan`, `investigate`, `review` or `verify` for inspection. Claude's read-only profile excludes shell and write tools. Claude's workspace-write profile offers confined workspace tools and CLI-managed Bash permissions. Neither profile creates an OS sandbox.
- Save the returned job ID. Wait with `fugato_wait` in bounded intervals. For `needs_answer` inspect the exact question and send `fugato_answer` with its job ID and current question ID. For action approvals review the complete operation, scope and user authorization. Use an offered answer or `Deny: <reason>`. Never broaden permissions to get past a denial.
- Use `fugato_steer` only on running jobs, then check receipt and delivery. Claude reads queued stream messages. Gemini picks up notes at its next bridge response or eligible denial recovery. Inspect unconfirmed steering before resending. Use `fugato_continue` for a completed thread and `fugato_cancel` to stop it. Keep provider and tool profile fixed.
- Read `fugato_status(jobId=..., includeDetails=true)`. Compare observed commands, actual files and independent checks with the criteria. An omitted exit code remains unknown. Record `type="verdict"` with `jobIds` and `verdict="accepted"`, `"rework"` or `"reassigned"`. Mark the final journal entry `closed="passed"`, `"blocked"` or `"abandoned"` only after the entire run ends.
