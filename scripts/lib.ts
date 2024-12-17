import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const BUILD = path.join(ROOT, "build");

export const CIRCUITS = ["age"];

export const bin = (name: string) => path.join(ROOT, "node_modules", ".bin", name);

export function run(cmd: string, args: string[]) {
  const r = spawnSync(cmd, args, { stdio: "inherit", cwd: ROOT });
  if (r.status !== 0) {
    throw new Error(`${path.basename(cmd)} ${args.join(" ")} -> exit ${r.status}`);
  }
}
