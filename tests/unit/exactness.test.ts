import { describe, expect, it } from "vitest";
import { exactnessLabels, getExactnessLabel } from "@/lib/exactness";

describe("exactness labels", () => {
  it.each([
    ["exact_day", "В этот день"],
    ["same_month", "В этом месяце"],
    ["same_year", "В этом году"],
    ["era", "Эпоха"],
  ] as const)("returns the Russian label for %s", (exactness, label) => {
    expect(getExactnessLabel(exactness)).toBe(label);
    expect(exactnessLabels[exactness]).toBe(label);
  });
});
