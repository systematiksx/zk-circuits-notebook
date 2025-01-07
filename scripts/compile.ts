import fs from "node:fs";
import { BUILD, CIRCUITS, HELPERS, bin, run } from "./lib.ts";

const targets = process.argv.length > 2 ? process.argv.slice(2) : [...CIRCUITS, ...HELPERS];

fs.mkdirSync(BUILD, { recursive: true });

for (const name of targets) {
  console.log(`\n== ${name}`);
  // circom2 wants paths relative to cwd (wasi preopens), so no absolute paths here
  run(bin("circom2"), [`circuits/${name}.circom`, "--r1cs", "--wasm", "--sym", "-o", "build", "-l", "node_modules"]);
}
