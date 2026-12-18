import { describe, expect, it } from "vitest";
import type { Deed } from "../../data/data";
import { addStep } from "../commands";
import { deedRow, memoryTable } from "./memoryGroup";

function deedTable(deed: Deed) {
  const rows = [deed];
  return { rows, deeds: memoryTable(rows) };
}

describe("addStep", () => {
  it("appends a step to a deed without steps and to one with steps", () => {
    const { rows, deeds } = deedTable(deedRow({ steps: undefined }));
    addStep(deeds, rows[0], "Soak");
    expect(rows[0].steps).toEqual(["Soak"]);
    addStep(deeds, rows[0], "Rinse");
    expect(rows[0].steps).toEqual(["Soak", "Rinse"]);
  });

  it("keeps the steps unchanged when the step is already there", () => {
    const { rows, deeds } = deedTable(deedRow({ steps: ["Soak"] }));
    addStep(deeds, rows[0], "Soak");
    expect(rows[0].steps).toEqual(["Soak"]);
  });
});
