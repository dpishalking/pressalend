import { describe, expect, it } from "vitest";
import { createStorySchema, leadFormSchema } from "@/lib/validation/schemas";

const validStory = {
  recipientName: "Анна",
  birthDate: "1990-05-03",
  countryCode: "RU",
  countryName: "Россия",
  city: "Москва",
  relationship: "mother",
  occasion: "birthday",
  urgency: "month",
  desiredReaction: ["touching"],
};

describe("validation schemas", () => {
  it("accepts a valid story payload", () => {
    expect(createStorySchema.safeParse(validStory).success).toBe(true);
  });

  it("accepts a minimal first-edition payload with defaults", () => {
    const result = createStorySchema.safeParse({
      recipientName: "Анна",
      birthDate: "1990-05-03",
      countryCode: "RU",
      countryName: "Россия",
      city: "Москва",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.relationship).toBe("other");
      expect(result.data.occasion).toBe("birthday");
      expect(result.data.urgency).toBe("just_browsing");
      expect(result.data.desiredReaction).toEqual([]);
    }
  });

  it("rejects a future birth date", () => {
    const result = createStorySchema.safeParse({ ...validStory, birthDate: "2999-01-01" });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toBe("Дата не может быть в будущем");
  });

  it("requires personal-data consent for a lead", () => {
    const result = leadFormSchema.safeParse({
      contactName: "Иван",
      contact: "ivan@example.com",
      preferredContactMethod: "email",
      consentPersonalData: false,
    });

    expect(result.success).toBe(false);
  });
});
