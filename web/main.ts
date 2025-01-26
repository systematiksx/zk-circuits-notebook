import * as snarkjs from "snarkjs";

const app = document.querySelector<HTMLDivElement>("#app")!;
app.textContent = `snarkjs loaded: ${Object.keys(snarkjs).join(", ")}`;
