import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../",import.meta.url));
const dest = path.join(root,"plugins/codex-fugato");
const read = relative => JSON.parse(fs.readFileSync(path.join(root,relative)));
const {name,version,license,type} = read("package.json");
const market = read(".agents/plugins/marketplace.json");
const manifest = read("plugins/codex-fugato/.codex-plugin/plugin.json");
if (manifest.version !== version || manifest.name !== name || market.plugins[0].name !== name) throw new Error("Plugin identity mismatch.");
for (const rel of ["server/dist","server/fugato","server/lib/session-mode.mjs","server/lib/state-store.mjs","LICENSE","NOTICE"]) {
  fs.cpSync(path.join(root,rel),path.join(dest,rel),{ recursive:true });
}
fs.writeFileSync(path.join(dest,"package.json"),JSON.stringify({name,version,license,type},null,2)+"\n");
// Codex 0.180 invokes plugin servers in the project directory. It passes
// PLUGIN_ROOT to hooks but leaves it literal in MCP arguments. Resolve only
// the configured marketplace and exact release, never a path under the project.
const launch = [
  "const path=require('node:path'),os=require('node:os')",
  "const home=process.env.CODEX_HOME || path.join(os.homedir(),'.codex')",
  "if(!path.isAbsolute(home)) throw new Error('CODEX_HOME must be absolute')",
  `const main=path.join(home,${JSON.stringify(`plugins/cache/${market.name}/${name}/${version}/server/dist/index.mjs`)})`,
  "process.argv.splice(1,0,main,'--host=codex')",
  "import(require('node:url').pathToFileURL(main).href)"
].join(";");
const config = { mcpServers: { fugato: {
  command:"node", args:["-e",launch],
  env_vars:["CODEX_HOME","CLAUDE_CONFIG_DIR","FUGATO_CLAUDE_BIN","FUGATO_CLAUDE_MODEL","FUGATO_CLAUDE_EFFORT","FUGATO_ANTIGRAVITY_BIN"],
  tool_timeout_sec:150
} } };
fs.writeFileSync(path.join(dest,".mcp.json"),JSON.stringify(config,null,2)+"\n");
