import { describe, expect, it } from "vitest";
import type { Deed } from "../../data/data";
import { addSteps } from "../commands";
import { deedRow, memoryTable } from "./memoryGroup";

function deedTable(deed: Deed) {
  const rows = [deed];
  return { rows, deeds: memoryTable(rows) };
}

describe("addSteps", () => {
  it("appends a step to a deed without steps and to one with steps", () => {
    const { rows, deeds } = deedTable(deedRow({ steps: undefined }));
    addSteps(deeds, rows[0], ["Soak"]);
    expect(rows[0].steps).toEqual(["Soak"]);
    addSteps(deeds, rows[0], ["Rinse"]);
    expect(rows[0].steps).toEqual(["Soak", "Rinse"]);
  });

  it("keeps the steps unchanged when the step is already there", () => {
    const { rows, deeds } = deedTable(deedRow({ steps: ["Soak"] }));
    addSteps(deeds, rows[0], ["Soak"]);
    expect(rows[0].steps).toEqual(["Soak"]);
  });

  it("appends several pasted steps at once and skips the ones already there", () => {
    const { rows, deeds } = deedTable(deedRow({ steps: ["Soak"] }));
    addSteps(deeds, rows[0], ["Soak", "Rinse", "Dry"]);
    expect(rows[0].steps).toEqual(["Soak", "Rinse", "Dry"]);
  });
});
