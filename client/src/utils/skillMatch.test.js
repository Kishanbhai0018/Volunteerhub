import { describe, expect, it } from "vitest";
import calculateSkillMatch from "./skillMatch";

describe("calculateSkillMatch", () => {
  it("calculates the percentage and matched skills", () => {
    expect(calculateSkillMatch(["Photography", "React"], ["Photography", "Management"])).toEqual({
      score: 50,
      matchedSkills: ["Photography"]
    });
  });

  it("returns a perfect match when no skills are required", () => {
    expect(calculateSkillMatch(["React"], [])).toEqual({
      score: 100,
      matchedSkills: []
    });
  });
});
