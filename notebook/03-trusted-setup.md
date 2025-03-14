# 03 - trusted setup (and why mine is a toy)

Groth16 and KZG-based PLONK both need a **structured reference string** (SRS): group elements that encode powers
of a secret field element `tau`:

```
[1]_1, [tau]_1, [tau^2]_1, ..., [tau^n]_1        (G1)
[1]_2, [tau]_2, ...                              (G2)
```

(`[x]_1` = `x * G1`, scalar mul of the generator.) For Groth16 there's also `alpha * tau^i`, `beta * tau^i` in
phase 1, and phase 2 adds a circuit-specific `delta`.

Nobody is supposed to know `tau` (and alpha, beta, delta). Whoever knows that trapdoor can produce a proof that
verifies for *any* public input, e.g. "I'm a member of the tree" without being one. It's called toxic waste for a
reason. Soundness depends on it, zero-knowledge doesn't (a bad setup can't leak your witness, it lets other people
lie).

## MPC ceremonies

The fix is a multi-party ceremony. Participant i takes the current SRS and multiplies their own random secret
`t_i` into it: `[tau^k]` -> `[(tau * t_i)^k] = t_i^k * [tau^k]`, which can be done without knowing tau. The final
`tau = t_1 * t_2 * ... * t_n`. If **one** participant generated `t_i` honestly and threw it away, nobody knows tau.
1-of-n trust. Each contribution comes with a proof that it was done correctly (snarkjs checks them in
`powersoftau verify` / `zkey verify`).

## phase 1 vs phase 2

- **phase 1 / powers of tau**: universal, depends only on the max size (2^k). Can be reused by every circuit up to
  that size. Big public ones exist (Hermez, Perpetual Powers of Tau) with hundreds of contributors.
- **phase 2**: Groth16 only. Specializes the SRS to one circuit (the `.zkey`), adds `delta`. New circuit -> new
  phase 2. If you change one constraint, you redo it.
- PLONK (KZG) only needs phase 1. `snarkjs plonk setup` is deterministic.

## what scripts/setup.ts does

```
snarkjs powersoftau new bn128 14 build/pot14_0000.ptau          # tau = 1, i.e. no secret at all yet
snarkjs powersoftau contribute pot14_0000 pot14_0001 -e="..."   # my single contribution
snarkjs powersoftau prepare phase2 pot14_0001 pot14_final       # slow part, see below

# per circuit, groth16:
snarkjs groth16 setup circuit.r1cs pot14_final.ptau circuit_0000.zkey
snarkjs zkey contribute circuit_0000.zkey circuit_final.zkey -e="..."
snarkjs zkey export verificationkey circuit_final.zkey circuit_vkey.json

# per circuit, plonk:
snarkjs plonk setup circuit.r1cs pot14_final.ptau circuit_plonk.zkey
```

`prepare phase2` is where the time goes (~2.5 min for 2^14 in docker on my laptop, ~25s for 2^12). It converts the
powers of tau into evaluations of the Lagrange basis polynomials `L_i(tau)` over the evaluation domain, which is a
bunch of FFTs "in the exponent". The prover needs them in that form.

Size started at 2^12, had to go to 2^14 because of PLONK, see 04.

## why it's a toy

- one contributor. If my container was compromised during that run, so is the setup. 1-of-1 trust.
- nobody but me verified anything. `npm run check-setup` runs `powersoftau verify` + `zkey verify`, but me
  checking my own contributions proves nothing to anyone else
- no beacon at the end (left a commented-out `zkey beacon` in setup.ts)

One thing I got wrong at first: I assumed the `-e="not random at all"` strings in setup.ts make the toxic waste
public. They don't. snarkjs (`getRandomRng` in `src/misc.js`) hashes 64 bytes from `crypto.getRandomValues`
together with the entropy string, the string is just *extra* entropy. So every `npm run setup` gives different
keys, and proofs from one run don't verify against a vkey from another run.

For anything real: use a public phase 1 (`.ptau` files from a big ceremony) and run a real phase 2 with several
people. Here I want everything generated locally so there's nothing downloaded to trust.
