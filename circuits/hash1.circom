pragma circom 2.1.6;

include "circomlib/circuits/poseidon.circom";

// same as hash2.circom, one input
component main = Poseidon(1);
