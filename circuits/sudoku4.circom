pragma circom 2.1.6;

include "circomlib/circuits/bitify.circom";

// 4x4 sudoku: rows, columns and 2x2 boxes all different.
// puzzle is public (0 = empty cell), solution is private.

template NonEqual() {
    signal input a;
    signal input b;
    signal inv;
    // a != b  <=>  a - b has an inverse
    inv <-- 1 / (a - b);
    (a - b) * inv === 1;
}

template AllDifferent(n) {
    signal input in[n];
    component ne[n * (n - 1) / 2];
    var k = 0;
    for (var i = 0; i < n; i++) {
        for (var j = i + 1; j < n; j++) {
            ne[k] = NonEqual();
            ne[k].a <== in[i];
            ne[k].b <== in[j];
            k++;
        }
    }
}

template Sudoku4() {
    signal input puzzle[4][4];
    signal input solution[4][4];

    // where the puzzle has a digit the solution must match it
    for (var i = 0; i < 4; i++) {
        for (var j = 0; j < 4; j++) {
            puzzle[i][j] * (puzzle[i][j] - solution[i][j]) === 0;
        }
    }

    // every cell is a digit 1..4: x - 1 fits in 2 bits.
    // without this any relabelling (4 -> 5, 4 -> p-1, ...) passes AllDifferent
    component digit[4][4];
    for (var i = 0; i < 4; i++) {
        for (var j = 0; j < 4; j++) {
            digit[i][j] = Num2Bits(2);
            digit[i][j].in <== solution[i][j] - 1;
        }
    }

    component rows[4];
    component cols[4];
    component boxes[4];
    for (var i = 0; i < 4; i++) {
        rows[i] = AllDifferent(4);
        cols[i] = AllDifferent(4);
        boxes[i] = AllDifferent(4);
        for (var j = 0; j < 4; j++) {
            rows[i].in[j] <== solution[i][j];
            cols[i].in[j] <== solution[j][i];
            // box i has its top-left corner at (2*(i\2), 2*(i%2))
            boxes[i].in[j] <== solution[2 * (i \ 2) + j \ 2][2 * (i % 2) + j % 2];
        }
    }
}

component main {public [puzzle]} = Sudoku4();
