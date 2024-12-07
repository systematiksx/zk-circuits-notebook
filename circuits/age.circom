pragma circom 2.1.6;

include "circomlib/circuits/comparators.circom";

// prove currentYear - birthYear >= minAge without revealing birthYear
template AgeCheck() {
    signal input birthYear;    // private
    signal input currentYear;  // public
    signal input minAge;       // public

    signal age;
    age <== currentYear - birthYear;

    // 8 bits is plenty for an age
    component gte = GreaterEqThan(8);
    gte.in[0] <== age;
    gte.in[1] <== minAge;
    gte.out === 1;
}

component main {public [currentYear, minAge]} = AgeCheck();
