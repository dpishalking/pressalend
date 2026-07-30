import { z } from "zod";
import { getStoryAccessFromRequest, limited, parseJson } from "@/server/http/route-helpers";
import { publishStoryShare, revokeStoryShare } from "@/server/services/story-generator";

const schema = z.object({
  access: z.string().trim().min(8).max(128).optional(),
  accessToken: z.string().trim().min(8).max(128).optional(),
  action: z.enum(["publish", "revoke"]).default("publish"),
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = limited(request, "story-share", 10);
  if (rateLimited) return rateLimited;
  const parsed = await parseJson(request, schema);
  if ("response" in parsed) return parsed.response;
  const access = getStoryAccessFromRequest(request, parsed.data);
  const slug = (await params).slug;
  if (parsed.data.action === "revoke") {
    const story = await revokeStoryShare(slug, access.accessToken);
    return story
      ? Response.json({ ok: true, story })
      : Response.json({ error: "Выпуск не найден." }, { status: 404 });
  }
  const published = await publishStoryShare(slug, access.accessToken);
  return published
    ? Response.json(published)
    : Response.json({ error: "Выпуск не найден." }, { status: 404 });
}
