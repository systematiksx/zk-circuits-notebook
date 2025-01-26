import fs from "node:fs";
import path from "node:path";
import { BUILD, ROOT } from "./lib.ts";

// copy vkey + proof + public from build/ to web/public/samples so the page has something to verify.
// run `npm run prove -- <name> [--plonk]` first. all three files have to come from the same setup run,
// keys are different every time (see notebook/03)
const OUT = path.join(ROOT, "web", "public", "samples");
const SAMPLES = ["age", "sudoku4", "merkle", "preimage", "age_plonk", "merkle_plonk"];

fs.mkdirSync(OUT, { recursive: true });
for (const id of SAMPLES) {
  for (const what of ["vkey", "proof", "public"]) {
    fs.copyFileSync(path.join(BUILD, `${id}_${what}.json`), path.join(OUT, `${id}_${what}.json`));
  }
}
fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify(SAMPLES) + "\n");
console.log(`${SAMPLES.length} samples -> ${path.relative(ROOT, OUT)}`);
