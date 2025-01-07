pragma circom 2.1.6;

include "circomlib/circuits/poseidon.circom";

// not a proof circuit. compiled only so scripts/ can compute poseidon with exactly the
// same constants as the real circuits, by running the witness generator.
component main = Poseidon(2);
