// An explicit maintainer operation. The plugin works without a sibling checkout.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../",import.meta.url));
if (!process.argv[2]) throw new Error("Pass the Anti-Fugato source directory.");
const from = path.resolve(process.argv[2]);
if (JSON.parse(fs.readFileSync(path.join(from,"package.json"))).name !== "anti-fugato")
  throw new Error("Expected an Anti-Fugato source tree.");
for (const rel of ["server","tests","hooks/pre-invocation.mjs"]) {
  fs.cpSync(path.join(from,rel),path.join(root,rel),{recursive:true,filter:file=>!file.endsWith("/dist") && !file.endsWith(".DS_Store")});
}
