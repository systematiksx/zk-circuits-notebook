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

| circuit  | r1cs constraints | plonk gates | plonk domain |
|----------|------------------|-------------|--------------|
| age      | 8                | 28          | 2^5          |
| sudoku4  | 120              | 256         | 2^8          |
| sudoku9  | 1701             | 3807        | 2^12         |
| merkle   | 1212             | 12369       | 2^14         |
| preimage | 213              | 2071        | 2^12         |

Poseidon is the worst case for this: its MDS mixing layer is a dense linear map, free in R1CS, a pile of addition
gates in vanilla PLONK. ~10x blowup on merkle and preimage (both basically just poseidon). sudoku9 has *more*
r1cs constraints than merkle but 3x fewer gates, its constraints are mostly `(a - b) * inv = 1`, short linear
combinations. (This is exactly why the plonkish systems people actually use have custom gates.)

## proof size

- Groth16: `pi_a` (G1), `pi_b` (G2), `pi_c` (G1) = 64 + 128 + 64 = **256 bytes** uncompressed, 128 compressed.
  Constant, doesn't depend on the circuit.
- PLONK (snarkjs flavor): 9 G1 points (`A, B, C, Z, T1, T2, T3, Wxi, Wxiw`) + 6 field elements
  (`eval_a, eval_b, eval_c, eval_s1, eval_s2, eval_zw`) = 9*64 + 6*32 = **768 bytes**. Also constant.

The snarkjs JSON is ~3x bigger than that (decimal strings, projective coordinates with the z = 1 at the end).

## numbers

Measured in the dev container (docker, node 22, laptop), median of 5 runs after one warmup. "prove" includes
witness generation, it's what you wait for when calling `fullProve`. Rerun after adding sudoku9 and preimage, the
old rows moved by a few ms, noise.

| circuit | r1cs constraints | protocol | proof bytes | proof json bytes | prove ms | verify ms |
|---|---|---|---|---|---|---|
| age | 8 | groth16 | 256 | 724 | 64 | 13.7 |
| age | 8 | plonk (2^5) | 768 | 2098 | 74 | 8.1 |
| sudoku4 | 120 | groth16 | 256 | 725 | 41 | 8.5 |
| sudoku4 | 120 | plonk (2^8) | 768 | 2101 | 189 | 8.3 |
| sudoku9 | 1701 | groth16 | 256 | 724 | 117 | 9.9 |
| sudoku9 | 1701 | plonk (2^12) | 768 | 2102 | 2087 | 8.7 |
| merkle | 1212 | groth16 | 256 | 724 | 104 | 11.6 |
| merkle | 1212 | plonk (2^14) | 768 | 2100 | 5595 | 7.7 |
| preimage | 213 | groth16 | 256 | 723 | 63 | 13.7 |
| preimage | 213 | plonk (2^12) | 768 | 2100 | 1472 | 7.3 |

Notes:

- age and sudoku4 are tiny, those numbers are mostly fixed overhead (loading the wasm, spinning up the worker
  threads, reading the zkey). Don't read anything into age being slower than sudoku4 for groth16.
- merkle: groth16 ~100ms vs plonk 5.6s, ~50x. The 10x gate blowup and then plonk does several FFTs over the 2^14
  domain plus MSMs over it, groth16 does a few MSMs over ~1.2k wires.
- sudoku9 vs merkle is the fun one: groth16 is about the same (more constraints, a bit slower), plonk is 2.7x
  faster because the domain is 2^12 instead of 2^14. Plonk cost tracks the domain size, which jumps in powers of 2.
- preimage is one poseidon: 63ms vs 1.5s.
- verification is ~10ms for both, constant in the circuit size (well, groth16 does one scalar mul per public
  input). Groth16 is one pairing product check with 4 pairings. `e(alpha, beta)` could be precomputed, the vkey
  even carries it as `vk_alphabeta_12`, but snarkjs' verify just does all 4. PLONK has 2 pairings but more scalar
  muls before. At this level the JS overhead dominates anyway.
- on chain Groth16 wins on both gas and calldata, which is why everyone still uses it despite the ceremony.

TODO: fflonk (snarkjs has it, supposed to be cheaper to verify on chain)
TODO: same table in the browser
