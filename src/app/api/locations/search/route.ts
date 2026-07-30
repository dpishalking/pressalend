import { z } from "zod";
import { geocodeCity } from "@/lib/providers/geocoding-provider";
import { limited } from "@/server/http/route-helpers";

const searchSchema = z.string().trim().min(2).max(100);

export async function GET(request: Request) {
  const rateLimited = limited(request, "location-search", 20);
  if (rateLimited) return rateLimited;
  const url = new URL(request.url);
  const city = searchSchema.safeParse(url.searchParams.get("q"));
  if (!city.success) return Response.json({ error: "Введите не менее двух символов." }, { status: 400 });
  const location = await geocodeCity(city.data, url.searchParams.get("countryCode") ?? undefined);
  return Response.json({ results: location ? [location] : [] });
}
