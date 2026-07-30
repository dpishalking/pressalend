import { describe, expect, it } from "vitest";
import { recommendGifts } from "@/lib/gifts/recommend";

describe("recommendGifts", () => {
  it("recommends urgent digital gifts when time is short", () => {
    expect(
      recommendGifts({
        urgency: "today_tomorrow",
        desiredReaction: ["guests_attention"],
        relationship: "friend",
        occasion: "birthday",
      }).map((gift) => gift.id),
    ).toEqual(["congratulatory_song", "digital_newspaper", "party_newspaper"]);
  });

  it("recommends a personal magazine when touching and not urgent", () => {
    expect(
      recommendGifts({
        desiredReaction: ["touching"],
        relationship: "colleague",
        occasion: "birthday",
        urgency: "month",
      }).map((gift) => gift.id),
    ).toEqual(["personal_magazine"]);
  });

  it("falls back to newspaper options", () => {
    expect(
      recommendGifts({
        desiredReaction: ["surprise"],
        relationship: "friend",
        occasion: "birthday",
      }).map((gift) => gift.id),
    ).toEqual(["newspaper", "digital_newspaper"]);
  });

  it("explains collected materials without inventing prices", () => {
    const [gift] = recommendGifts({
      desiredReaction: ["touching"],
      relationship: "mother",
      occasion: "birthday",
      urgency: "month",
      hasCover: true,
      familyMemoryCount: 3,
      photoCount: 7,
      historyFactCount: 2,
    });
    expect(gift?.reason).toContain("первая полоса");
    expect(gift?.reason).not.toMatch(/\d+\s*₽|срок|дней до/i);
  });
});
