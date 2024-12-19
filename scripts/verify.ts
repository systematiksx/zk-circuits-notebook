import path from "node:path";
import * as snarkjs from "snarkjs";
import { BUILD, readJson, releaseCurve } from "./lib.ts";

const name = process.argv[2] ?? "age";
const file = (suffix: string) => path.join(BUILD, `${name}_${suffix}.json`);

const ok = await snarkjs.groth16.verify(readJson(file("vkey")), readJson(file("public")), readJson(file("proof")));
console.log(`${name}: ${ok ? "valid" : "INVALID"}`);

await releaseCurve();
process.exitCode = ok ? 0 : 1;
