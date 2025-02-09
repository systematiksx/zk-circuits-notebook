import path from "node:path";
import * as snarkjs from "snarkjs";
import { BUILD, CIRCUITS, ROOT, readJson, releaseCurve } from "./lib.ts";

// groth16 vs plonk on the same circuits/inputs. needs compile + setup first.
// prove time = witness + proof (what you actually wait for), median of RUNS after one warmup
const RUNS = 20;

// proof as raw affine points + scalars, uncompressed (what a verifier contract takes):
// G1 = 64 bytes, G2 = 128 bytes, Fr = 32 bytes. snarkjs keeps points projective in json,
// the trailing z coordinate isn't counted.
function proofBytes(proof: object): number {
  let n = 0;
  for (const [k, v] of Object.entries(proof)) {
    if (k === "protocol" || k === "curve") continue;
    if (typeof v === "string") n += 32;
    else if (Array.isArray(v[0])) n += 128;
    else n += 64;
  }
  return n;
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

async function time<T>(fn: () => Promise<T>): Promise<[T, number]> {
  const t0 = performance.now();
  const r = await fn();
  return [r, performance.now() - t0];
}

async function bench(name: string, plonk: boolean) {
  const input = readJson(path.join(ROOT, "inputs", `${name}.json`));
  const wasm = path.join(BUILD, `${name}_js`, `${name}.wasm`);
  const zkey = path.join(BUILD, plonk ? `${name}_plonk.zkey` : `${name}_final.zkey`);
  const vkey = readJson(path.join(BUILD, plonk ? `${name}_plonk_vkey.json` : `${name}_vkey.json`));

  type Res = { proof: object; publicSignals: snarkjs.PublicSignals };
  const prove = (): Promise<Res> =>
    plonk ? snarkjs.plonk.fullProve(input, wasm, zkey) : snarkjs.groth16.fullProve(input, wasm, zkey);
  const verify = (pub: snarkjs.PublicSignals, proof: any) =>
    plonk ? snarkjs.plonk.verify(vkey, pub, proof) : snarkjs.groth16.verify(vkey, pub, proof);

  const proveMs: number[] = [];
  const verifyMs: number[] = [];
  let last: Res | undefined;
  for (let i = 0; i <= RUNS; i++) {
    const [res, tp] = await time(prove);
    const [ok, tv] = await time(() => verify(res.publicSignals, res.proof));
    if (!ok) throw new Error(`${name}: proof didn't verify`);
    if (i === 0) continue; // warmup
    proveMs.push(tp);
    verifyMs.push(tv);
    last = res;
  }

  return {
    proofBytes: proofBytes(last!.proof),
    jsonBytes: JSON.stringify(last!.proof).length,
    prove: median(proveMs),
    verify: median(verifyMs),
    // plonk vkey has the domain size, groth16 doesn't need one
    power: plonk ? vkey.power : undefined,
  };
}

const rows: string[] = [];
for (const name of CIRCUITS) {
  const { nConstraints } = (await snarkjs.r1cs.info(path.join(BUILD, `${name}.r1cs`))) as any;
  for (const plonk of [false, true]) {
    const r = await bench(name, plonk);
    rows.push(
      `| ${name} | ${nConstraints} | ${plonk ? `plonk (2^${r.power})` : "groth16"} | ${r.proofBytes} | ${r.jsonBytes} | ${r.prove.toFixed(0)} | ${r.verify.toFixed(1)} |`,
    );
    console.error(rows.at(-1));
  }
}

console.log(`\n| circuit | r1cs constraints | protocol | proof bytes | proof json bytes | prove ms | verify ms |`);
console.log(`|---|---|---|---|---|---|---|`);
console.log(rows.join("\n"));

await releaseCurve();
