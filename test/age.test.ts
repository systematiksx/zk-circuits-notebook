import { afterAll, describe, expect, it } from "vitest";
import { releaseCurve } from "../scripts/lib.ts";
import { prove, verify } from "./helpers.ts";

describe("age", () => {
  afterAll(releaseCurve);

  it("proves 30 >= 18", async () => {
    const { proof, publicSignals } = await prove("age", { birthYear: 1995, currentYear: 2025, minAge: 18 });
    expect(publicSignals).toEqual(["2025", "18"]);
    expect(await verify("age", publicSignals, proof)).toBe(true);
  });

  it("exactly 18 is ok", async () => {
    const { proof, publicSignals } = await prove("age", { birthYear: 2007, currentYear: 2025, minAge: 18 });
    expect(await verify("age", publicSignals, proof)).toBe(true);
  });

  it("can't reuse a proof for a higher threshold", async () => {
    const { proof } = await prove("age", { birthYear: 2005, currentYear: 2025, minAge: 18 });
    expect(await verify("age", ["2025", "21"], proof)).toBe(false);
  });

  it("17 can't prove anything", async () => {
    await expect(prove("age", { birthYear: 2008, currentYear: 2025, minAge: 18 })).rejects.toThrow(/Assert Failed/);
  });
});
