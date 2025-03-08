# notebook

roughly in order:

1. [what is a witness](01-witness.md)
2. [constraints and R1CS](02-r1cs.md)
3. [trusted setup](03-trusted-setup.md)
4. [groth16 vs plonk](04-groth16-vs-plonk.md)
5. [merkle membership](05-merkle.md) (wip)

everything refers to the circuits in `../circuits`. run `npm run compile && npm run setup` first, the commands
assume build/ exists. `snarkjs` is the local one from node_modules (`npx snarkjs ...`).
