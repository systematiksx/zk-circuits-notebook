import fs from "node:fs";
import path from "node:path";
import * as snarkjs from "snarkjs";
import { BUILD, ROOT, readJson, releaseCurve } from "./lib.ts";

const name = process.argv[2] ?? "age";
const input = readJson(path.join(ROOT, "inputs", `${name}.json`));

const { proof, publicSignals } = await snarkjs.groth16.fullProve(
  input,
  path.join(BUILD, `${name}_js`, `${name}.wasm`),
  path.join(BUILD, `${name}_final.zkey`),
);
console.log("public:", publicSignals);

fs.writeFileSync(path.join(BUILD, `${name}_proof.json`), JSON.stringify(proof, null, 2));
fs.writeFileSync(path.join(BUILD, `${name}_public.json`), JSON.stringify(publicSignals, null, 2));

await releaseCurve();
