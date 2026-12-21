#!/usr/bin/env node
// Records one probe answer in knowledge-graph.json and redraws the graph.
//   node mark.mjs <knowledge-graph.json> <qid> <nodeId> <known|unknown> <pick> <confidence> "<verbatim words>" "<note>"
// On the first answer knowledge-graph.json is started from territory.json.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [file, qid, nodeId, state, picked, conf, said, note] = process.argv.slice(2);
if (!file || !qid || !nodeId || !["known", "unknown"].includes(state)) {
  console.error('usage: mark.mjs <knowledge-graph.json> <qid> <nodeId> <known|unknown> <pick> <confidence> "<verbatim words>" "<note>"');
  process.exit(1);
}
if (!existsSync(file)) copyFileSync(join(dirname(file), "territory.json"), file);

const g = JSON.parse(readFileSync(file, "utf8"));
const n = g.nodes.find((x) => x.id === nodeId);
if (!n) {
  console.error(`No node "${nodeId}" in ${file}. Node ids: ${g.nodes.map((x) => x.id).join(", ")}`);
  process.exit(1);
}
n.state = state;
if (note) n.note = note;
n.evidence ??= [];
if (said) n.evidence.push(said);
g.questions ??= [];
g.questions.push({ id: qid, nodeId, picked, confidence: conf ?? "", said: said || "" });
writeFileSync(file, JSON.stringify(g, null, 2));

execFileSync(process.execPath, [fileURLToPath(new URL("./render-graph.mjs", import.meta.url)), file], { stdio: "ignore" });

const count = (s) => g.nodes.filter((x) => x.state === s).length;
console.log(`${qid} ${nodeId} → ${state} (known ${count("known")}, unknown ${count("unknown")}, untested ${count("untested")})`);
