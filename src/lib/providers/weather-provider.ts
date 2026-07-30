import type { SourceFact } from "@/types/source-fact";
import { fetchWithRetry } from "@/lib/providers/http";

const weatherLabels: Record<number, string> = {
  0: "ясно", 1: "преимущественно ясно", 2: "переменная облачность", 3: "пасмурно",
  45: "туман", 48: "изморозевый туман", 51: "слабая морось", 53: "морось",
  55: "сильная морось", 61: "небольшой дождь", 63: "дождь", 65: "сильный дождь",
  71: "небольшой снег", 73: "снег", 75: "сильный снег", 80: "ливень", 81: "ливень",
  82: "сильный ливень", 95: "гроза", 96: "гроза с градом", 99: "сильная гроза с градом",
};

export function weatherCodeToRussian(code: number): string {
  return weatherLabels[code] ?? "данные о погоде";
}

export async function getHistoricalWeather(
  latitude: number,
  longitude: number,
  date: string,
  countryCode?: string,
): Promise<SourceFact | null> {
  const year = Number(date.slice(0, 4));
  if (!Number.isInteger(year) || year < 1940) return null;
  const params = new URLSearchParams({
    latitude: String(latitude), longitude: String(longitude), start_date: date, end_date: date,
    daily: "weather_code,temperature_2m_max,temperature_2m_min", timezone: "auto",
  });
  try {
    const response = await fetchWithRetry(`https://archive-api.open-meteo.com/v1/archive?${params}`);
    const data = (await response.json()) as { daily?: { weather_code?: number[]; temperature_2m_max?: number[]; temperature_2m_min?: number[] } };
    const code = data.daily?.weather_code?.[0];
    if (typeof code !== "number") return null;
    const max = data.daily?.temperature_2m_max?.[0];
    const min = data.daily?.temperature_2m_min?.[0];
    const temperature = [min, max].every((value) => typeof value === "number")
      ? ` Температура: от ${Math.round(min!)}° до ${Math.round(max!)}°C.`
      : "";
    return {
      id: `weather-${date}-${latitude}-${longitude}`,
      category: "weather",
      title: `Погода: ${weatherCodeToRussian(code)}`,
      summary: `По данным архива Open-Meteo, в этот день было: ${weatherCodeToRussian(code)}.${temperature}`,
      exactness: "exact_day",
      sourceName: "Open-Meteo",
      sourceUrl: "https://open-meteo.com/",
      eventDate: date,
      countryCode,
      confidence: "high",
    };
  } catch {
    return null;
  }
}
