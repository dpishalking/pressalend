import { describe, expect, it } from "vitest";
import { weatherCodeToRussian } from "@/lib/providers/weather-provider";

describe("weatherCodeToRussian", () => {
  it.each([
    [0, "ясно"],
    [63, "дождь"],
    [71, "небольшой снег"],
    [95, "гроза"],
    [999, "данные о погоде"],
  ])("translates weather code %i", (code, expected) => {
    expect(weatherCodeToRussian(code)).toBe(expected);
  });
});
