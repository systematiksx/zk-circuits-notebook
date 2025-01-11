import fs from "node:fs";
import path from "node:path";
import * as snarkjs from "snarkjs";
import { BUILD, ROOT, readJson, releaseCurve } from "./lib.ts";

// npm run prove -- <circuit> [--plonk]
const args = process.argv.slice(2);
const plonk = args.includes("--plonk");
const name = args.find((a) => !a.startsWith("--")) ?? "age";

const input = readJson(path.join(ROOT, "inputs", `${name}.json`));
const wasm = path.join(BUILD, `${name}_js`, `${name}.wasm`);

const t0 = performance.now();
const { proof, publicSignals } = plonk
  ? await snarkjs.plonk.fullProve(input, wasm, path.join(BUILD, `${name}_plonk.zkey`))
  : await snarkjs.groth16.fullProve(input, wasm, path.join(BUILD, `${name}_final.zkey`));
console.log(`${plonk ? "plonk" : "groth16"} proof in ${(performance.now() - t0).toFixed(0)}ms`);
console.log("public:", publicSignals);

const out = (what: string) => path.join(BUILD, `${name}${plonk ? "_plonk" : ""}_${what}.json`);
fs.writeFileSync(out("proof"), JSON.stringify(proof, null, 2));
fs.writeFileSync(out("public"), JSON.stringify(publicSignals, null, 2));

await releaseCurve();
