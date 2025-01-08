pragma circom 2.1.6;

include "circomlib/circuits/poseidon.circom";
include "circomlib/circuits/mux1.circom";

// one level up the tree: hash (cur, sibling) or (sibling, cur)
template HashLevel() {
    signal input cur;
    signal input sibling;
    signal input isRight;  // 1 if cur is the right child
    signal output out;

    isRight * (1 - isRight) === 0;

    // MultiMux1: out[k] = s ? c[k][1] : c[k][0]
    component mux = MultiMux1(2);
    mux.c[0][0] <== cur;
    mux.c[0][1] <== sibling;
    mux.c[1][0] <== sibling;
    mux.c[1][1] <== cur;
    mux.s <== isRight;

    out <== Poseidon(2)([mux.out[0], mux.out[1]]);
}

// "I know (secret, salt) whose commitment poseidon(secret, salt) is a leaf of the tree with this root"
// leaf position and path stay private
template MerkleMembership(depth) {
    signal input root;
    signal input secret;
    signal input salt;
    signal input siblings[depth];
    signal input pathIndices[depth];

    signal leaf <== Poseidon(2)([secret, salt]);

    component level[depth];
    for (var i = 0; i < depth; i++) {
        level[i] = HashLevel();
        level[i].cur <== i == 0 ? leaf : level[i - 1].out;
        level[i].sibling <== siblings[i];
        level[i].isRight <== pathIndices[i];
    }

    root === level[depth - 1].out;
}

// 16 leaves. small on purpose
component main {public [root]} = MerkleMembership(4);
