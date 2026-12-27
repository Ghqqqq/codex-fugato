// Real local Codex and Claude CLIs, disposable homes, loopback model fixtures.
// No project, credential, network model or published marketplace is needed.
import http from "node:http";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const exec = promisify(execFile);
const repo = fileURLToPath(new URL("../", import.meta.url));
const home = fs.mkdtempSync(path.join(os.tmpdir(), "fugato-install-"));
const cwd = path.join(home, "work"), codexHome = path.join(home, ".codex");
for (const dir of [cwd, codexHome]) fs.mkdirSync(dir);
const shim = path.join(home,"test-claude");
const env = { HOME:home, CODEX_HOME:codexHome, PATH:process.env.PATH, FUGATO_CLAUDE_BIN:shim,
  NO_PROXY:"localhost,127.0.0.1", no_proxy:"localhost,127.0.0.1" };
const codex = args => {
  const job = exec("codex",args,{cwd,env,timeout:35000,maxBuffer:4*1024*1024});
  job.child.stdin.end();
  return job;
};
let turns = 0, calls = 0, seenBridge = false, seenTools = false;
const fixture = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  if (!req.url.startsWith("/v1/")) { res.writeHead(404).end(); return; }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks)); } catch { res.writeHead(400).end(); return; }
  const send = (type, data={}) => res.write(`event: ${type}\ndata: ${JSON.stringify({type,...data})}\n\n`);
  res.writeHead(200, {"Content-Type":"text/event-stream"});
  if (req.url.startsWith("/v1/responses")) {
    const id = "resp_"+(++turns);
    seenTools ||= body.tools.some(t=>t.name==="mcp__fugato" && t.tools?.some(s=>s.name==="fugato_start"));
    const item = turns === 1 ? {type:"function_call",namespace:"mcp__fugato",name:"fugato_start",
      call_id:"call_worker",id:"fc_1",arguments:JSON.stringify({role:"scan",title:"Inspect parser",prompt:"Check repository",waitSec:12})} :
      {type:"message",role:"assistant",id:"msg_ok",content:[{type:"output_text",text:"done"}]};
    send("response.created",{response:{id}});
    send("response.output_item.added",{output_index:0,item});
    send("response.output_item.done",{output_index:0,item});
    send("response.completed",{response:{id,status:"completed",output:[item],usage:{input_tokens:10,output_tokens:2,total_tokens:12}}});
  } else if (req.url.startsWith("/v1/messages")) {
    const tool = ++calls === 1;
    const name = "mcp__anti_fugato_parent__workspace_list";
    const names = body.tools?.map(t=>t.name) || [];
    seenBridge ||= names.includes(name) && !names.includes("Bash") && !names.some(n=>n.endsWith("__workspace_edit"));
    send("message_start",{message:{type:"message",id:"msg_"+calls,role:"assistant",model:body.model,
      content:[],stop_reason:null,stop_sequence:null,usage:{input_tokens:3,output_tokens:1}}});
    send("content_block_start",{index:0,content_block:tool ? {type:"tool_use",id:"toolu_1",name,input:{}} : {type:"text",text:""}});
    const reply = JSON.stringify(body.messages).includes("marker.txt") ? "Workspace verified" : "Missing marker";
    send("content_block_delta",{index:0,delta:tool ? {type:"input_json_delta",partial_json:'{"path":"."}'} : {type:"text_delta",text:reply}});
    send("content_block_stop",{index:0});
    send("message_delta",{delta:{stop_reason:tool?"tool_use":"end_turn",stop_sequence:null},usage:{output_tokens:5}});
    send("message_stop");
  }
  res.end();
});
try {
  fixture.listen(0,"127.0.0.1");
  await once(fixture,"listening");
  const url="http://127.0.0.1:"+fixture.address().port;
  fs.writeFileSync(path.join(cwd,"marker.txt"),"Fixture");
  fs.writeFileSync(shim, `#!/bin/sh
export ANTHROPIC_API_KEY=test-local ANTHROPIC_BASE_URL=${url} CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1
exec claude "$@"
`,{mode:0o700});
  await codex(["plugin","marketplace","add",repo,"--json"]);
  await codex(["plugin","add","codex-fugato@fugato-local","--json"]);
  fs.appendFileSync(path.join(codexHome,"config.toml"),`
[plugins."codex-fugato@fugato-local".mcp_servers.fugato.tools.fugato_start]
approval_mode="approve"
[model_providers.fixture]
name="Loopback fixture"
base_url="${url}/v1"
wire_api="responses"
`);
  const { stdout } = await codex(["exec","--json","--skip-git-repo-check","--trust",
    "-c",'approval_policy="never"',"-c",'model_provider="fixture"',"-m","gpt-5.4","fixture"]);
  const events = stdout.trim().split("\n").map(row=>JSON.parse(row));
  const thread = events.find(e=>e.type==="thread.started").thread_id;
  const tool = events.find(e=>e.type==="item.completed" && e.item?.type==="mcp_tool_call")?.item;
  assert.equal(tool?.status, "completed", tool?.error?.message);
  const answer = tool.result.structured_content;
  assert.equal(answer.status, "completed", answer.error || "Expected completed report");
  assert.equal(answer.summary, "Workspace verified");
  const index = JSON.parse(fs.readFileSync(path.join(codexHome,"plugin_data/codex-fugato/index.json")));
  assert.equal(index.jobs[0].conversation.rootId,thread);
  assert.ok(seenBridge && seenTools);
  console.log("Codex plugin install → Codex CLI → Claude print → workspace_list → report and owner verified.");
} finally {
  fixture.closeAllConnections();
  fixture.close();
  fs.rmSync(home,{recursive:true,force:true});
}
