import { createStorySchema } from "@/lib/validation/schemas";
import { generateStory } from "@/server/services/story-generator";
import { limited, parseJson } from "@/server/http/route-helpers";

export async function POST(request: Request) {
  const rateLimited = limited(request, "story-generation", 3, 10 * 60_000);
  if (rateLimited) return rateLimited;
  const parsed = await parseJson(request, createStorySchema);
  if ("response" in parsed) return parsed.response;
  if (parsed.data.honeypot) return Response.json({ ok: true, storyId: null });
  const input = { ...parsed.data, recipientName: parsed.data.recipientName.trim(), city: parsed.data.city.trim() };
  try {
    return Response.json(await generateStory(input), { status: 201 });
  } catch {
    return Response.json({ error: "Не удалось собрать выпуск. Попробуйте ещё раз." }, { status: 503 });
  }
}
