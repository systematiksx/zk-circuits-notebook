import fs from "node:fs";
import path from "node:path";
import * as snarkjs from "snarkjs";
import { BUILD, ROOT } from "./lib.ts";

const name = process.argv[2] ?? "age";
const input = JSON.parse(fs.readFileSync(path.join(ROOT, "inputs", `${name}.json`), "utf8"));

const { proof, publicSignals } = await snarkjs.groth16.fullProve(
  input,
  path.join(BUILD, `${name}_js`, `${name}.wasm`),
  path.join(BUILD, `${name}_final.zkey`),
);
console.log(publicSignals);

fs.writeFileSync(path.join(BUILD, `${name}_proof.json`), JSON.stringify(proof, null, 2));
fs.writeFileSync(path.join(BUILD, `${name}_public.json`), JSON.stringify(publicSignals, null, 2));
