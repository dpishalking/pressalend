import { describe, expect, it } from "vitest";
import { generateSlug, slugify, transliterate } from "@/lib/slug";

describe("slug helpers", () => {
  it("transliterates Cyrillic characters", () => {
    expect(transliterate("Щука Ёж")).toBe("shchuka ezh");
    expect(slugify("Юрий Гагарин!")).toBe("yuriy-gagarin");
  });

  it("formats a date in generated slugs", () => {
    expect(generateSlug("Анна", "1990-05-03")).toBe("anna-03-05-1990");
  });

  it("uses a name-only slug when the date is invalid", () => {
    expect(generateSlug("Анна", "not-a-date")).toBe("anna");
  });
});
