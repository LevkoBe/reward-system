import { describe, expect, it } from "vitest";
import { deleteScopeOf } from "../deviceData";

describe("what deleting a group reaches", () => {
  it("wipes a local group, deletes a shared group for everyone from the admin's device, and only leaves it elsewhere", () => {
    expect(deleteScopeOf("local", true)).toBe("local");
    expect(deleteScopeOf("shared", true)).toBe("everyone");
    expect(deleteScopeOf("shared", false)).toBe("device");
  });
});
