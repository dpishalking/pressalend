import { describe, expect, it } from "vitest";
import {
  createFamilyColumn,
  createPersonalHeadline,
  createQuoteOfIssue,
} from "@/lib/ai/templates";

describe("personal layer templates", () => {
  const input = {
    recipientName: "Анна",
    valuedFor: "умеет слушать и поддерживать",
    signaturePhrase: "Главное — не торопиться",
    familyMemory: "Как однажды вся семья опоздала на поезд и смеялась всю дорогу домой.",
  };

  it("builds headline and quote only from provided answers", () => {
    expect(createPersonalHeadline(input)).toContain("умеет слушать");
    expect(createQuoteOfIssue(input)).toBe(input.signaturePhrase);
    expect(createFamilyColumn(input)).toContain(input.familyMemory);
    expect(createFamilyColumn(input)).not.toMatch(/война|президент|хит/i);
  });
});
