import { describe, expect, it } from "vitest";
import getCageOutlines from ".";

describe("getCageOutlines", () => {
  // An L-shaped cage: cells 0, 1 and 9 (top-left corner of the grid), plus a single cell 10.
  const outlines = getCageOutlines([
    { cells: [0, 1, 9], sum: 12 },
    { cells: [10], sum: 4 },
  ]);

  it("puts the sum in the cage's top-left cell only", () => {
    expect(outlines[1].sum).toBe(12);
    expect(outlines[2].sum).toBeUndefined();
    expect(outlines[10].sum).toBeUndefined();
    expect(outlines[11].sum).toBe(4);
  });

  it("draws sides that border another cage", () => {
    expect(outlines[1]).toMatchObject({ top: true, left: true, right: false, bottom: false });
    expect(outlines[2]).toMatchObject({ top: true, right: true, bottom: true, left: false });
    expect(outlines[10]).toMatchObject({ top: false, left: true, bottom: true, right: true });
  });

  it("marks inner corners of the L", () => {
    expect(outlines[1].cornerBottomRight).toBe(true);
    expect(outlines[2].cornerBottomLeft).toBe(false);
  });

  it("returns nothing for classic games", () => {
    expect(getCageOutlines(undefined)).toEqual({});
  });
});
