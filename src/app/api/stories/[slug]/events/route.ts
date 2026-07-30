import { z } from "zod";
import { getStoryAccessFromRequest, limited, parseJson } from "@/server/http/route-helpers";
import { recordStoryEvent } from "@/server/services/story-generator";

const eventSchema = z.object({
  eventName: z.string().trim().min(1).max(100),
  payload: z.record(z.string(), z.unknown()).optional().default({}),
  access: z.string().trim().min(8).max(128).optional(),
  accessToken: z.string().trim().min(8).max(128).optional(),
  share: z.string().trim().min(8).max(128).optional(),
  honeypot: z.string().max(0).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = limited(request, "story-event", 30);
  if (rateLimited) return rateLimited;
  const parsed = await parseJson(request, eventSchema);
  if ("response" in parsed) return parsed.response;
  if (parsed.data.honeypot) return Response.json({ ok: true });
  const access = getStoryAccessFromRequest(request, parsed.data);
  const event = await recordStoryEvent(
    (await params).slug,
    parsed.data.eventName,
    parsed.data.payload,
    access,
  );
  return event ? Response.json({ ok: true }) : Response.json({ error: "Выпуск не найден." }, { status: 404 });
}
