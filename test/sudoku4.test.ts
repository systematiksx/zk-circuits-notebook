import { afterAll, describe, expect, it } from "vitest";
import { readJson, releaseCurve } from "../scripts/lib.ts";
import { prove, verify } from "./helpers.ts";

type Grid = number[][];
const sample: { puzzle: Grid; solution: Grid } = readJson("inputs/sudoku4.json");
const copy = (g: Grid) => g.map((row) => [...row]);

describe("sudoku4", () => {
  afterAll(releaseCurve);

  it("valid solution proves and verifies", async () => {
    const { proof, publicSignals } = await prove("sudoku4", sample);
    // public signals = the puzzle, flattened
    expect(publicSignals).toEqual(sample.puzzle.flat().map(String));
    expect(await verify("sudoku4", publicSignals, proof)).toBe(true);
  });

  it("solution that ignores a clue fails", async () => {
    const solution = copy(sample.solution);
    // swap two columns: still a valid sudoku, but doesn't match the puzzle anymore
    for (const row of solution) [row[0], row[1]] = [row[1], row[0]];
    await expect(prove("sudoku4", { puzzle: sample.puzzle, solution })).rejects.toThrow();
  });

  it("duplicate in a row fails", async () => {
    const solution = copy(sample.solution);
    solution[1][1] = 3; // row 1 is now 3 3 1 2
    await expect(prove("sudoku4", { puzzle: sample.puzzle, solution })).rejects.toThrow();
  });
});
