import type { SourceFactExactness } from "@/types/source-fact";

export const exactnessLabels: Record<SourceFactExactness, string> = {
  exact_day: "В этот день",
  same_month: "В этом месяце",
  same_year: "В этом году",
  era: "Эпоха",
};

export function getExactnessLabel(exactness: SourceFactExactness): string {
  return exactnessLabels[exactness];
}
