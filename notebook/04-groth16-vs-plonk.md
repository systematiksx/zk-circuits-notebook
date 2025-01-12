# 04 - groth16 vs plonk

Same circuits, same inputs, both backends from snarkjs. `npm run bench` after compile + setup.

## setup

- **Groth16**: universal phase 1 (powers of tau) + a *circuit-specific* phase 2. Change one constraint and you
  need a new phase 2 ceremony. In this repo that's the `zkey contribute` step in `scripts/setup.ts`.
- **PLONK**: only the universal phase 1. `snarkjs plonk setup` is deterministic, no contributions, anyone can
  redo it from the ptau and the r1cs and get the same key.

For a toy repo that doesn't matter much (my "ceremonies" are one contributor with hardcoded entropy anyway, see
03), for a real deployment it's the main argument for PLONK.

## size of the circuit

The prover cost depends on a different number for each:

- Groth16: number of R1CS constraints (and wires). Linear combinations are free.
- PLONK: number of gates. snarkjs converts the R1CS to vanilla PLONK gates (`qL*a + qR*b + qO*c + qM*a*b + qC = 0`),
  every gate has 2 inputs, so a linear combination of k signals costs ~k-1 extra addition gates.

| circuit | r1cs constraints | plonk gates | plonk domain |
|---------|------------------|-------------|--------------|
| age     | 8                | 28          | 2^5          |
| sudoku4 | 120              | 256         | 2^8          |
| merkle  | 1212             | 12369       | 2^14         |

Poseidon is the worst case for this: its MDS mixing layer is a dense linear map, free in R1CS, a pile of addition
gates in vanilla PLONK. 10x blowup on the merkle circuit. (This is exactly why the plonkish systems people
actually use have custom gates.)

## proof size

- Groth16: `pi_a` (G1), `pi_b` (G2), `pi_c` (G1) = 64 + 128 + 64 = **256 bytes** uncompressed, 128 compressed.
  Constant, doesn't depend on the circuit.
- PLONK (snarkjs flavor): 9 G1 points (`A, B, C, Z, T1, T2, T3, Wxi, Wxiw`) + 6 field elements
  (`eval_a, eval_b, eval_c, eval_s1, eval_s2, eval_zw`) = 9*64 + 6*32 = **768 bytes**. Also constant.

The snarkjs JSON is ~3x bigger than that (decimal strings, projective coordinates with the z = 1 at the end).

## numbers

Measured in the dev container (docker, node 22, laptop), median of 5 runs after one warmup. "prove" includes
witness generation, it's what you wait for when calling `fullProve`.

| circuit | r1cs constraints | protocol | proof bytes | proof json bytes | prove ms | verify ms |
|---|---|---|---|---|---|---|
| age | 8 | groth16 | 256 | 721 | 59 | 13.3 |
| age | 8 | plonk (2^5) | 768 | 2099 | 74 | 8.2 |
| sudoku4 | 120 | groth16 | 256 | 719 | 42 | 8.3 |
| sudoku4 | 120 | plonk (2^8) | 768 | 2098 | 178 | 8.6 |
| merkle | 1212 | groth16 | 256 | 722 | 134 | 13.9 |
| merkle | 1212 | plonk (2^14) | 768 | 2098 | 5657 | 7.5 |

Notes:

- age and sudoku4 are tiny, those numbers are mostly fixed overhead (loading the wasm, spinning up the worker
  threads, reading the zkey). Don't read anything into age being slower than sudoku4 for Grtoh16.
- merkle is the only one with real work in it: groth16 134ms vs plonk 5.7s, ~40x. The 10x gate blowup and then
  plonk does several FFTs over the 2^14 domain plus MSMs over it, groth16 does a few MSMs over ~1.2k wires.
- verification is ~10ms for both, constant in the circuit size. Groth16 is one pairing product check (4 pairings,
  one of them `e(alpha, beta)` is in the vkey precomputed), PLONK has 2 pairings but more scalar muls before.
  At this level the JS overhead dominates anyway.
- on chain Groth16 wins on both gas and calldata, which is why everyone still uses it despite the ceremony.

TODO: fflonk (snarkjs has it, supposed to be cheaper to verify on chain)
TODO: same table in the browser
