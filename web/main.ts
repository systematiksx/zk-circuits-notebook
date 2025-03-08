import * as snarkjs from "snarkjs";
import "./style.css";

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const text = (id: string) => $<HTMLTextAreaElement>(`#${id}`).value;

$("#app").innerHTML = `
  <p>
    paste a verification key, public signals and proof (json, as written by snarkjs) and hit verify.
    nothing leaves the page.
  </p>
  <p>
    <label>sample <select id="sample"></select></label>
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

// samples are copied from build/ by `npm run samples`
async function loadSample(id: string) {
  for (const what of ["vkey", "public", "proof"]) {
    const res = await fetch(`samples/${id}_${what}.json`);
    $<HTMLTextAreaElement>(`#${what}`).value = await res.text();
  }
  $("#result").textContent = "";
}

const select = $<HTMLSelectElement>("#sample");
const ids: string[] = await (await fetch("samples/index.json")).json();
select.innerHTML = ids.map((id) => `<option>${id}</option>`).join("");
select.addEventListener("change", () => loadSample(select.value));
await loadSample(ids[0]);

$("#verify").addEventListener("click", verify);
