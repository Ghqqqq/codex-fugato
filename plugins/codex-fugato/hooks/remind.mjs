import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { modeReminder } from "../server/lib/session-mode.mjs";
import { safeReadJson } from "../server/lib/state-store.mjs";

try {
  const { session_id:id } = JSON.parse(fs.readFileSync(0, "utf8"));
  if (!id || typeof id !== "string") process.exit(0);
  const dir = path.join(process.env.CODEX_HOME || path.join(os.homedir(),".codex"),"plugin_data/codex-fugato");
  const index = safeReadJson(path.join(dir,"index.json"), {});
  const pending = index.jobs?.filter(j => j.conversation?.rootId === id &&
    (j.status === "needs_answer" || (j.completedAt && !j.reportDeliveredAt))).slice(0,5) || [];
  const context = [modeReminder(dir, {rootId:id})];
  if (pending.length) context.push("Inspect fugato_status before continuing. Workers with pending questions or undelivered results: " +
    pending.map(j=>j.id).filter(v=>/^[a-z0-9_]+$/.test(v)).join(", "));
  if (context.some(Boolean)) console.log(JSON.stringify({hookSpecificOutput: {
    hookEventName:"UserPromptSubmit",additionalContext:context.filter(Boolean).join("\n")
  }}));
} catch { /* optional notifications must never block the host */ }
