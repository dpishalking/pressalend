import { fetchWithRetry } from "@/lib/providers/http";

export type GeocodingResult = {
  name: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timezone?: string;
};

export async function geocodeCity(city: string, countryCode?: string): Promise<GeocodingResult | null> {
  const params = new URLSearchParams({ name: city, count: "1", language: "ru", format: "json" });
  if (countryCode) params.set("countryCode", countryCode);
  try {
    const response = await fetchWithRetry(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
    const data = (await response.json()) as { results?: Array<Record<string, unknown>> };
    const result = data.results?.[0];
    if (!result || typeof result.latitude !== "number" || typeof result.longitude !== "number") return null;
    return {
      name: String(result.name),
      country: String(result.country ?? ""),
      countryCode: String(result.country_code ?? countryCode ?? "").toUpperCase(),
      latitude: result.latitude,
      longitude: result.longitude,
      timezone: typeof result.timezone === "string" ? result.timezone : undefined,
    };
  } catch {
    return null;
  }
}
