import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT } from "./lib.ts";
import { poseidon2 } from "./poseidon.ts";

export const DEPTH = 4; // must match circuits/merkle.circom
const P = 21888242871839275222246405745257275088548364400416034343698204186575808495617n;

// deterministic fake members so inputs/merkle.json doesn't change on every run
const field = (label: string) => BigInt("0x" + createHash("sha256").update(label).digest("hex")) % P;

export const MEMBERS = ["alice", "bob", "carol", "dave", "erin", "frank", "grace"].map((name) => ({
  name,
  secret: field(`secret:${name}`),
  salt: field(`salt:${name}`),
}));

// levels[0] = leaves (padded with 0), ... levels[DEPTH] = [root]
export async function buildTree(leaves: bigint[]): Promise<bigint[][]> {
  const padded = [...leaves];
  while (padded.length < 2 ** DEPTH) padded.push(0n);
  const levels = [padded];
  for (let d = 0; d < DEPTH; d++) {
    const prev = levels[d];
    const next: bigint[] = [];
    for (let i = 0; i < prev.length; i += 2) next.push(await poseidon2(prev[i], prev[i + 1]));
    levels.push(next);
  }
  return levels;
}

export function pathFor(levels: bigint[][], index: number) {
  const siblings: string[] = [];
  const pathIndices: number[] = [];
  for (let d = 0, idx = index; d < DEPTH; d++, idx >>= 1) {
    siblings.push(levels[d][idx ^ 1].toString());
    pathIndices.push(idx & 1);
  }
  return { siblings, pathIndices };
}

// circuit input for one of MEMBERS
export async function membershipInput(who: string) {
  const index = MEMBERS.findIndex((m) => m.name === who);
  if (index < 0) throw new Error(`no member called ${who}`);
  const leaves: bigint[] = [];
  for (const m of MEMBERS) leaves.push(await poseidon2(m.secret, m.salt));
  const levels = await buildTree(leaves);
  const me = MEMBERS[index];
  return {
    root: levels[DEPTH][0].toString(),
    secret: me.secret.toString(),
    salt: me.salt.toString(),
    ...pathFor(levels, index),
  };
}

// npm run merkle-input -- [member]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const who = process.argv[2] ?? "erin";
  const input = await membershipInput(who);
  fs.writeFileSync(path.join(ROOT, "inputs", "merkle.json"), JSON.stringify(input, null, 2) + "\n");
  console.log(`root ${input.root}\nwrote inputs/merkle.json for ${who}`);
}
