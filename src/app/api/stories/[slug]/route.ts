import { deleteStorySchema } from "@/lib/validation/schemas";
import { getStoryAccessFromRequest, limited, parseJson } from "@/server/http/route-helpers";
import { deleteStoryByToken, getStoryBySlug } from "@/server/services/story-generator";

type Context = { params: Promise<{ slug: string }> };

export async function GET(request: Request, { params }: Context) {
  const rateLimited = limited(request, "story-get", 60);
  if (rateLimited) return rateLimited;
  const { slug } = await params;
  const access = getStoryAccessFromRequest(request);
  const story = await getStoryBySlug(slug, access);
  return story
    ? Response.json(story)
    : Response.json({ error: "Выпуск не найден." }, { status: 404 });
}

export async function DELETE(request: Request, { params }: Context) {
  const rateLimited = limited(request, "story-delete", 5, 15 * 60_000);
  if (rateLimited) return rateLimited;
  const { slug } = await params;
  const parsed = await parseJson(request, deleteStorySchema);
  if ("response" in parsed) return parsed.response;
  const deleted = await deleteStoryByToken(slug, parsed.data.token);
  return deleted
    ? new Response(null, { status: 204 })
    : Response.json({ error: "Выпуск не найден." }, { status: 404 });
}
