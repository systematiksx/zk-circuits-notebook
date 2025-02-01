pragma circom 2.1.6;

include "circomlib/circuits/bitify.circom";
include "circomlib/circuits/comparators.circom";
include "lib/alldiff.circom";

// 9x9, same idea as sudoku4.circom
template Sudoku9() {
    signal input puzzle[9][9];
    signal input solution[9][9];

    for (var i = 0; i < 9; i++) {
        for (var j = 0; j < 9; j++) {
            puzzle[i][j] * (puzzle[i][j] - solution[i][j]) === 0;
        }
    }

    // digits 1..9. 0..8 isn't a power of two range so two steps:
    // Num2Bits(4) puts x - 1 in 0..15, then LessThan(4) cuts it to 0..8.
    // LessThan on its own is not enough, it assumes the inputs already fit in 4 bits
    // (x - 1 = p - 3 would pass it)
    component bits[9][9];
    component lt[9][9];
    for (var i = 0; i < 9; i++) {
        for (var j = 0; j < 9; j++) {
            bits[i][j] = Num2Bits(4);
            bits[i][j].in <== solution[i][j] - 1;
            lt[i][j] = LessThan(4);
            lt[i][j].in[0] <== solution[i][j] - 1;
            lt[i][j].in[1] <== 9;
            lt[i][j].out === 1;
        }
    }

    component rows[9];
    component cols[9];
    component boxes[9];
    for (var i = 0; i < 9; i++) {
        rows[i] = AllDifferent(9);
        cols[i] = AllDifferent(9);
        boxes[i] = AllDifferent(9);
        for (var j = 0; j < 9; j++) {
            rows[i].in[j] <== solution[i][j];
            cols[i].in[j] <== solution[j][i];
            boxes[i].in[j] <== solution[3 * (i \ 3) + j \ 3][3 * (i % 3) + j % 3];
        }
    }
}

component main {public [puzzle]} = Sudoku9();
