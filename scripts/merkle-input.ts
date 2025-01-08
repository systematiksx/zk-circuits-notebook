import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib.ts";
import { poseidon2 } from "./poseidon.ts";

const DEPTH = 4; // must match circuits/merkle.circom
const P = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;

// deterministic fake members so inputs/merkle.json doesn't change on every run
const field = (label: string) => BigInt("0x" + createHash("sha256").update(label).digest("hex")) % P;

const members = ["alice", "bob", "carol", "dave", "erin", "frank", "grace"].map((name) => ({
  name,
  secret: field(`secret:${name}`),
  salt: field(`salt:${name}`),
}));

const leaves: bigint[] = [];
for (const m of members) leaves.push(await poseidon2(m.secret, m.salt));
while (leaves.length < 2 ** DEPTH) leaves.push(0n); // empty slots

// levels[0] = leaves ... levels[DEPTH] = [root]
const levels: bigint[][] = [leaves];
for (let d = 0; d < DEPTH; d++) {
  const prev = levels[d];
  const next: bigint[] = [];
  for (let i = 0; i < prev.length; i += 2) next.push(await poseidon2(prev[i], prev[i + 1]));
  levels.push(next);
  console.log("level", d + 1, next.map((x) => x.toString().slice(0, 10)));
}
const root = levels[DEPTH][0];

const who = process.argv[2] ?? "erin";
let idx = members.findIndex((m) => m.name === who);
if (idx < 0) throw new Error(`no member called ${who}`);
const me = members[idx];

const siblings: string[] = [];
const pathIndices: number[] = [];
for (let d = 0; d < DEPTH; d++) {
  siblings.push(levels[d][idx ^ 1].toString());
  pathIndices.push(idx & 1);
  idx >>= 1;
}
console.log("path", pathIndices);

const input = {
  root: root.toString(),
  secret: me.secret.toString(),
  salt: me.salt.toString(),
  siblings,
  pathIndices,
};
fs.writeFileSync(path.join(ROOT, "inputs", "merkle.json"), JSON.stringify(input, null, 2) + "\n");
console.log(`root ${root}\nwrote inputs/merkle.json for ${who}`);
