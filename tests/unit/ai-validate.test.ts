import { describe, expect, it } from "vitest";
import { validateAiText } from "@/lib/ai/llm-provider";

describe("validateAiText", () => {
  it("accepts text containing only allowed numbers", () => {
    expect(validateAiText("В 1990 году было 3,5 миллиона жителей.", ["1990", "3.5"])).toBe(true);
  });

  it("rejects text containing an unknown number", () => {
    expect(validateAiText("В 1991 году было 3,5 миллиона жителей.", ["1990", "3.5"])).toBe(false);
  });
});
