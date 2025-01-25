import path from "node:path";
import * as snarkjs from "snarkjs";
import { BUILD } from "./lib.ts";

// poseidon computed by the circuit itself (circuits/hash1.circom, hash2.circom):
// witness[0] is the constant 1, witness[1] is the first (and only) output.
// slow-ish (loads the wasm every call) but it can't disagree with the circuits.
// sanity: poseidon2(1n, 2n) = 7853200120776062878684798364095072458815029376092732009249414926327459813530
async function poseidon(inputs: bigint[]): Promise<bigint> {
  const n = inputs.length;
  const wtns = { type: "mem" };
  await snarkjs.wtns.calculate({ inputs }, path.join(BUILD, `hash${n}_js`, `hash${n}.wasm`), wtns);
  const w = (await snarkjs.wtns.exportJson(wtns as any)) as unknown as bigint[];
  return w[1];
}

export const poseidon1 = (x: bigint) => poseidon([x]);
export const poseidon2 = (a: bigint, b: bigint) => poseidon([a, b]);
