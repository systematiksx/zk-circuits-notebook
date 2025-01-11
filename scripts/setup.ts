import fs from "node:fs";
import path from "node:path";
import { BUILD, CIRCUITS, ROOT, bin, run } from "./lib.ts";

// toy ceremony. one contributor, entropy hardcoded below -> anyone reading this repo
// knows the toxic waste and can forge proofs. fine for learning, useless for anything else.
// 2^12 was enough for groth16 but plonk merkle is ~12.4k gates
const POWER = 14;

const snarkjs = (...args: string[]) => run(bin("snarkjs"), args);
const ptau = (step: string) => `build/pot${POWER}_${step}.ptau`;

function phase1() {
  if (fs.existsSync(path.join(ROOT, ptau("final")))) {
    console.log(`${ptau("final")} already there, skipping phase 1`);
    return;
  }
  snarkjs("powersoftau", "new", "bn128", String(POWER), ptau("0000"));
  snarkjs("powersoftau", "contribute", ptau("0000"), ptau("0001"), "--name=first", "-e=not random at all");
  snarkjs("powersoftau", "prepare", "phase2", ptau("0001"), ptau("final"));
}

function groth16(name: string) {
  const z = (step: string) => `build/${name}_${step}.zkey`;
  snarkjs("groth16", "setup", `build/${name}.r1cs`, ptau("final"), z("0000"));
  snarkjs("zkey", "contribute", z("0000"), z("final"), "--name=me", "-e=more test entropy");
  snarkjs("zkey", "export", "verificationkey", z("final"), `build/${name}_vkey.json`);
}

// plonk: no per-circuit ceremony, the universal phase 1 is enough
function plonk(name: string) {
  snarkjs("plonk", "setup", `build/${name}.r1cs`, ptau("final"), `build/${name}_plonk.zkey`);
  snarkjs("zkey", "export", "verificationkey", `build/${name}_plonk.zkey`, `build/${name}_plonk_vkey.json`);
}

fs.mkdirSync(BUILD, { recursive: true });
phase1();
const targets = process.argv.length > 2 ? process.argv.slice(2) : CIRCUITS;
for (const name of targets) {
  console.log(`\n== ${name}`);
  groth16(name);
  plonk(name);
}
