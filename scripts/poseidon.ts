import path from "node:path";
import * as snarkjs from "snarkjs";
import { BUILD } from "./lib.ts";

const HASH_WASM = path.join(BUILD, "hash2_js", "hash2.wasm");

// poseidon(a, b) computed by the circuit itself: witness[0] is the constant 1,
// witness[1] is the first (and only) output.
// slow-ish (loads the wasm every call) but it can't disagree with the circuits.
// sanity: poseidon2(1n, 2n) = 7853200120776062878684798364095072458815029376092732009249414926327459813530
export async function poseidon2(a: bigint, b: bigint): Promise<bigint> {
  const wtns = { type: "mem" };
  await snarkjs.wtns.calculate({ inputs: [a, b] }, HASH_WASM, wtns);
  const w = (await snarkjs.wtns.exportJson(wtns as any)) as unknown as bigint[];
  return w[1];
}
