import { afterEach, describe, expect, it } from "vitest";
import { tickMs } from "../../rules/rules";
import { kingdomNow, skipKingdomHours } from "../kingdomClock";

describe("kingdom test clock", () => {
  afterEach(() => localStorage.clear());

  it("moves the kingdom ahead of real time by every skipped hour, adding up", () => {
    skipKingdomHours(1);
    skipKingdomHours(24);
    const leadMs = kingdomNow().getTime() - Date.now();
    expect(leadMs).toBeGreaterThan(25 * tickMs - 1000);
    expect(leadMs).toBeLessThanOrEqual(25 * tickMs);
  });
});
