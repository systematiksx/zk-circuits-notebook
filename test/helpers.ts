import path from "node:path";
import * as snarkjs from "snarkjs";
import { BUILD, readJson } from "../scripts/lib.ts";

export async function prove(name: string, input: Record<string, unknown>) {
  return snarkjs.groth16.fullProve(
    input as snarkjs.CircuitSignals,
    path.join(BUILD, `${name}_js`, `${name}.wasm`),
    path.join(BUILD, `${name}_final.zkey`),
  );
}

export async function verify(name: string, publicSignals: snarkjs.PublicSignals, proof: snarkjs.Groth16Proof) {
  const vkey = readJson(path.join(BUILD, `${name}_vkey.json`));
  return snarkjs.groth16.verify(vkey, publicSignals, proof);
}
