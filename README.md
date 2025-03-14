# zk-circuits-notebook

notes + circuits while learning circom / snarkjs.

nothing here is audited, don't use it for anything real.

## what's here

- `circuits/` - circom 2 circuits
  - `age.circom` - currentYear - birthYear >= minAge, birth year stays private
  - `sudoku4.circom`, `sudoku9.circom` - "I know a solution to this sudoku"
  - `merkle.circom` - membership in a poseidon merkle tree (depth 4, 16 leaves)
  - `preimage.circom` - I know x with poseidon(x) = h
  - `hash1.circom`, `hash2.circom` - helpers, only used to compute poseidon from js
- `scripts/` - compile / setup / prove / verify / bench, typescript run with node's type stripping
- `test/` - vitest. valid inputs prove + verify, bad ones fail
- `notebook/` - the notes: witness, r1cs, trusted setup, groth16 vs plonk
- `web/` - vite page that verifies a proof in the browser

## run

needs node 22 (`--experimental-strip-types`). compiler is `circom2` from npm (circom built to wasm), so no rust
toolchain needed.

```sh
npm ci
npm run compile        # all circuits -> build/
npm run setup          # toy ptau ceremony (2^14, takes a few min) + groth16 and plonk keys
npm run check-setup    # snarkjs verifies the ceremony + the groth16 zkeys
npm test

npm run prove -- merkle             # groth16, input from inputs/merkle.json
npm run prove -- merkle --plonk
npm run verify -- merkle [--plonk]
npm run bench                       # groth16 vs plonk table

npm run samples && npm run web      # copy proofs to web/public/samples, start vite
```

the big stuff (.ptau, .zkey, .r1cs, .wasm, .wtns) lives in build/ and isn't committed, regenerate it. the keys and
proofs in web/public/samples are from one setup run on my machine, they won't match your build/.

## todo

- noir: the installer is a curl | bash script, didn't want that on this machine. maybe noir_wasm later
- tests for sudoku9 and preimage
- notebook: merkle chapter, plonk arithmetization
- fflonk next to groth16 / plonk in the bench
