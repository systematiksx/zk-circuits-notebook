import * as snarkjs from "snarkjs";

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const text = (id: string) => $<HTMLTextAreaElement>(`#${id}`).value;

$("#app").innerHTML = `
  <p>
    paste a verification key, public signals and proof (json, as written by snarkjs) and hit verify.
    nothing leaves the page.
  </p>
  <p>
    <button id="verify">verify</button>
    <span id="result"></span>
  </p>
  <div class="cols">
    <label>verification key<textarea id="vkey" spellcheck="false"></textarea></label>
    <label>public signals<textarea id="public" spellcheck="false"></textarea></label>
    <label>proof<textarea id="proof" spellcheck="false"></textarea></label>
  </div>
`;

async function verify() {
  const result = $("#result");
  result.className = "";
  result.textContent = "verifying...";
  try {
    const vkey = JSON.parse(text("vkey"));
    const pub = JSON.parse(text("public"));
    const proof = JSON.parse(text("proof"));
    const t0 = performance.now();
    const ok =
      vkey.protocol === "plonk"
        ? await snarkjs.plonk.verify(vkey, pub, proof)
        : await snarkjs.groth16.verify(vkey, pub, proof);
    const ms = (performance.now() - t0).toFixed(0);
    result.textContent = `${ok ? "valid" : "INVALID"} (${vkey.protocol}, ${ms}ms)`;
    result.className = ok ? "ok" : "bad";
  } catch (e) {
    result.textContent = `error: ${(e as Error).message}`;
    result.className = "bad";
  }
}

$("#verify").addEventListener("click", verify);
