pragma circom 2.1.6;

template NonEqual() {
    signal input a;
    signal input b;
    signal inv;
    // a != b  <=>  a - b has an inverse
    inv <-- 1 / (a - b);
    (a - b) * inv === 1;
}

// n*(n-1)/2 constraints. fine for 4 and 9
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
