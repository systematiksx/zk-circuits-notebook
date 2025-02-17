# 01 - what is a witness

A circom circuit is a system of equations over a prime field. For the bn128 curve (aka BN254) that field is
F_p with

```
p = 21888242871839275222246405745257275088548364400416034343698204186575808495617
```

Every `signal` is a variable in F_p. There are no negative numbers and no overflow in the usual sense, everything
wraps around mod p. Keep that in mind, half of the bugs in circuits come from forgetting it.

The **witness** is just an assignment of a value to every variable ("wire") of the circuit:

- wire 0 is always the constant `1`
- then the public outputs, then the public inputs
- then the private inputs
- then all the intermediate signals the compiler kept

A proof says "I know a witness that satisfies all the constraints, and its public part is X". The private part
never leaves the prover.

## the age circuit, by hand

`circuits/age.circom` checks `currentYear - birthYear >= minAge`. Input:

```json
{ "birthYear": 1994, "currentYear": 2024, "minAge": 18 }
```

Compute the witness and dump it:

```sh
npm run compile -- age
npx snarkjs wtns calculate build/age_js/age.wasm inputs/age.json build/age.wtns
npx snarkjs wtns export json build/age.wtns build/age_wtns.json
```

```
[ "1", "2024", "18", "1994", "1", "1", "0", "0", "1", "1", "1" ]
```

To know which wire is which, look at `build/age.sym` (columns: label, wire index, component, name):

```
1,1,3,main.currentYear
2,2,3,main.minAge
3,3,3,main.birthYear
4,-1,3,main.age
...
11,4,0,main.gte.lt.n2b.out[0]
...
17,10,0,main.gte.lt.n2b.out[6]
18,-1,0,main.gte.lt.n2b.out[7]
19,-1,0,main.gte.lt.n2b.out[8]
```

A `-1` wire index means the signal got optimized away: circom (default `-O1`) removes linear constraints by
substitution, so `age`, `gte.out` etc. don't exist as wires anymore, they are linear combinations of other wires.

Where do the bits come from? `GreaterEqThan(8)` is `LessThan(8)` with the arguments swapped, and `LessThan(n)`
does the classic trick:

```
x = in[0] + 2^n - in[1]
```

decompose `x` into n+1 bits and look at the top bit. Here `in[0] = minAge = 18`, `in[1] = age + 1 = 31`, so
`x = 18 + 256 - 31 = 243 = 0b011110011`. Low bits first: `1,1,0,0,1,1,1,1,0`. The first seven are the wires 4..10
above. Top bit is 0 -> `18 < 31` -> age >= 18. ok.

## witness generation vs constraints

This is the part that took me a while. Circom has two kinds of statements mixed together:

- `<--` assigns a value. Only runs in the witness generator (the `.wasm`). Says nothing to the verifier.
- `===` adds a constraint. Ends up in the R1CS. Says nothing about how to compute the value.
- `<==` is both at once.

The `.wasm` is a convenience for an honest prover. A dishonest prover doesn't have to use it, they can write any
witness they like and only the constraints stop them. So the question to ask about every circuit is not "does
my witness generator compute the right thing" but "is there any *other* assignment that satisfies the
constraints". If yes the circuit is underconstrained.

Num2Bits is the canonical example:

```circom
out[i] <-- (in >> i) & 1;     // computation, free for the prover to ignore
out[i] * (out[i] - 1) === 0;  // constraint: out[i] is 0 or 1
...
lc1 === in;                   // constraint: the bits recombine to in
```

The `>>` and `&` don't exist in a field. They only make sense in the witness generator. The two `===` lines are
what makes the bits actually bits.

TODO: example of an underconstrained circuit that still "works" with the wasm
