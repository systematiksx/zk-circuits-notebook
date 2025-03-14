import { CIRCUITS, PTAU_POWER, bin, run } from "./lib.ts";

// let snarkjs check the toy ceremony (notebook/03).
// powersoftau verify walks the whole contribution chain in the ptau, zkey verify recomputes the
// circuit-specific part from r1cs + ptau and checks the phase 2 contribution on top.
// groth16 zkeys only, plonk setup has no contributions to check.
const snarkjs = (...args: string[]) => run(bin("snarkjs"), args);
const ptau = `build/pot${PTAU_POWER}_final.ptau`;

snarkjs("powersoftau", "verify", ptau);

const targets = process.argv.length > 2 ? process.argv.slice(2) : CIRCUITS;
for (const name of targets) {
  console.log(`\n== ${name}`);
  snarkjs("zkey", "verify", `build/${name}.r1cs`, ptau, `build/${name}_final.zkey`);
}
