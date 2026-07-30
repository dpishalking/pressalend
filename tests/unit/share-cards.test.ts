import { describe, expect, it } from "vitest";
import { buildShareCardCopy } from "@/lib/story/share-cards";

describe("share card copy", () => {
  it("keeps cards safe by default without name", () => {
    const card = buildShareCardCopy({
      format: "world_when_born",
      detail: "В этот день произошло важное событие.",
    });
    expect(card.title).toContain("мой близкий");
    expect(card.detail).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  it("includes name only when explicitly allowed", () => {
    const card = buildShareCardCopy({
      format: "main_discovery",
      detail: "Открытие выпуска",
      includeName: true,
      displayName: "Анна",
    });
    expect(card.footer).toContain("Анна");
  });
});
