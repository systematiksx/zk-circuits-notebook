import path from "node:path";
import * as snarkjs from "snarkjs";
import { BUILD, readJson, releaseCurve } from "./lib.ts";

// npm run verify -- <circuit> [--plonk]
const args = process.argv.slice(2);
const plonk = args.includes("--plonk");
const name = args.find((a) => !a.startsWith("--")) ?? "age";
const file = (what: string) => path.join(BUILD, `${name}${plonk ? "_plonk" : ""}_${what}.json`);

const vkey = readJson(file("vkey"));
const pub = readJson(file("public"));
const proof = readJson(file("proof"));
const ok = plonk ? await snarkjs.plonk.verify(vkey, pub, proof) : await snarkjs.groth16.verify(vkey, pub, proof);
console.log(`${name} (${plonk ? "plonk" : "groth16"}): ${ok ? "valid" : "INVALID"}`);

await releaseCurve();
process.exitCode = ok ? 0 : 1;
