# 05 - merkle membership (wip)

`circuits/merkle.circom`: "I know `(secret, salt)` such that `poseidon(secret, salt)` is one of the leaves of the
tree with root R". Only R is public. Which leaf, the path and the secret all stay private.

## the tree

- leaf = `poseidon(secret, salt)`, a commitment. The salt is there so the leaf doesn't leak low-entropy secrets
  (anyone could hash every birth date / phone number / whatever and compare).
- node = `poseidon(left, right)`, empty slots are `0`.
- depth 4, 16 leaves, 7 fake members (`scripts/merkle-tree.ts`, secrets derived from sha256 of their names so the
  sample input is stable).

The js side computes poseidon by running `circuits/hash2.circom` through the witness generator and reading
`witness[1]`. No second poseidon implementation in js that could disagree with circomlib's constants.

## one level

```circom
isRight * (1 - isRight) === 0;      // path bit is a bit
// MultiMux1: out[k] = s ? c[k][1] : c[k][0]
(left, right) = isRight ? (sibling, cur) : (cur, sibling)
out <== Poseidon(2)([left, right]);
```

Things that went wrong / are easy to get wrong:

- I had the mux backwards the first time (`c[k][0]` is what you get for `s = 0`). The witness generator then
  computes some other root and `root === level[depth-1].out` fails. At least that kind of bug fails loudly.
- dropping `isRight * (1 - isRight) === 0` would be the quiet kind: `isRight = 2` makes the mux output
  `cur + 2*(sibling - cur)`, which is not a tree node at all. Probably not exploitable to fake membership with
  poseidon in the way, but there's no reason to find out. The test `path index has to be a bit` checks it.

## cost

5 poseidons (leaf + 4 levels) = 1212 r1cs constraints, 12369 plonk gates. That's what pushed the ceremony from
2^12 to 2^14, see 04. Real systems (semaphore, tornado style pools) use depth 20-32, so ~5-8k r1cs constraints,
fine for groth16, and the reason they use groth16.

## TODO

- nullifiers: right now the same member can prove membership as many times as they want and nobody can tell it's
  the same person. that's a feature for anonymous login, a bug for voting. semaphore does
  `nullifier = poseidon(secret, externalNullifier)` as an extra public output
- bigger depth, needs a bigger ptau for plonk (or just skip plonk for it)
