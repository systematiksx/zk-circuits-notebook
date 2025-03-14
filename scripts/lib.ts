import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const BUILD = path.join(ROOT, "build");

// toy ceremony size, 2^12 was enough for groth16 but plonk merkle is ~12.4k gates
export const PTAU_POWER = 14;

export const CIRCUITS = ["age", "sudoku4", "sudoku9", "merkle", "preimage"];
// compiled but no keys, see circuits/hash2.circom
export const HELPERS = ["hash1", "hash2"];

export const bin = (name: string) => path.join(ROOT, "node_modules", ".bin", name);

export function run(cmd: string, args: string[]) {
  const r = spawnSync(cmd, args, { stdio: "inherit", cwd: ROOT });
  if (r.status !== 0) {
    throw new Error(`${path.basename(cmd)} ${args.join(" ")} -> exit ${r.status}`);
  }
}

export const readJson = (file: string) => JSON.parse(fs.readFileSync(file, "utf8"));

// ffjavascript caches the bn128 curve (and its worker pool) on globalThis and never
// shuts it down, so node just sits there after the proof. snarkjs' own cli calls process.exit()
export async function releaseCurve() {
  const curve = (globalThis as any).curve_bn128;
  if (curve) await curve.terminate();
}
