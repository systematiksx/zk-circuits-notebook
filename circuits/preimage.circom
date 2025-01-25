pragma circom 2.1.6;

include "circomlib/circuits/poseidon.circom";

// "I know x with poseidon(x) == hash". the hello world of zk
template Preimage() {
    signal input x;
    signal input hash;

    signal h <== Poseidon(1)([x]);
    h === hash;
}

component main {public [hash]} = Preimage();
