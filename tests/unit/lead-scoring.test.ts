import { describe, expect, it } from "vitest";
import { scoreLead, type LeadScoreInput } from "@/lib/lead-scoring/score";

describe("scoreLead", () => {
  it("adds points for contact, urgency, occasion, relationship, and interest signals", () => {
    expect(scoreLead({
      contact: " anna@example.com ",
      urgency: "today_tomorrow",
      occasion: "jubilee",
      relationship: "mother",
      requestedNewspaper: true,
      hasDeliveryAddress: true,
      examplesClicked: true,
    })).toEqual({ score: 100, temperature: "hot" });
  });

  const temperatureCases: Array<[LeadScoreInput, { score: number; temperature: string }]> = [
    [{}, { score: 0, temperature: "cold" }],
    [{ contact: "anna@example.com", urgency: "days_8_14" }, { score: 35, temperature: "interested" }],
    [{ contact: "anna@example.com", urgency: "week", occasion: "jubilee" }, { score: 50, temperature: "warm" }],
    [{ contact: "anna@example.com", urgency: "today_tomorrow", requestedNewspaper: true, hasDeliveryAddress: true }, { score: 75, temperature: "hot" }],
  ];

  it.each(temperatureCases)("assigns the correct temperature band for %o", (input, expected) => {
    expect(scoreLead(input)).toEqual(expected);
  });
});
