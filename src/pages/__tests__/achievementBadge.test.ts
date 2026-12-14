import { describe, expect, it } from "vitest";
import { closestToUnlocking, type AchievementBadge } from "../achievementBadge";

function badgeAt(achievementId: string, progress: number, measure: number, nextAt: number | null): AchievementBadge {
  return { achievementId, name: achievementId, icon: "star", levels: 3, progress: { level: 1, nextAt, progress, measure } };
}

describe("closestToUnlocking", () => {
  const halfway = badgeAt("halfway", 0.5, 5, 10);
  const nearly = badgeAt("nearly", 0.9, 9, 10);
  const maxed = badgeAt("maxed", 1, 30, null);

  it("shows the badge with the most progress towards its next level, whatever the order", () => {
    expect(closestToUnlocking([halfway, nearly])?.achievementId).toBe("nearly");
    expect(closestToUnlocking([nearly, halfway])?.achievementId).toBe("nearly");
  });

  it("skips a badge already at its top level", () => {
    expect(closestToUnlocking([maxed, halfway])?.achievementId).toBe("halfway");
    expect(closestToUnlocking([halfway, maxed])?.achievementId).toBe("halfway");
  });

  it("breaks a tie in progress by the fewest steps to go", () => {
    const fewSteps = badgeAt("fewSteps", 0.5, 2, 4);
    expect(closestToUnlocking([halfway, fewSteps])?.achievementId).toBe("fewSteps");
    expect(closestToUnlocking([fewSteps, halfway])?.achievementId).toBe("fewSteps");
  });

  it("shows the first badge when every badge is at its top level, and none when there are no badges", () => {
    const alsoMaxed = badgeAt("alsoMaxed", 1, 50, null);
    expect(closestToUnlocking([maxed, alsoMaxed])?.achievementId).toBe("maxed");
    expect(closestToUnlocking([])).toBeUndefined();
  });
});
