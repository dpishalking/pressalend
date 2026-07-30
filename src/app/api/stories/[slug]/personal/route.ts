import { personalStoryInputSchema } from "@/lib/validation/schemas";
import { getStoryAccessFromRequest, limited, parseJson } from "@/server/http/route-helpers";
import { submitPersonalStoryInput } from "@/server/services/story-generator";
import { z } from "zod";

const schema = personalStoryInputSchema.extend({
  access: z.string().trim().min(8).max(128).optional(),
  accessToken: z.string().trim().min(8).max(128).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = limited(request, "personal-layer", 8);
  if (rateLimited) return rateLimited;
  const parsed = await parseJson(request, schema);
  if ("response" in parsed) return parsed.response;
  const access = getStoryAccessFromRequest(request, parsed.data);
  const story = await submitPersonalStoryInput(
    (await params).slug,
    {
      valuedFor: parsed.data.valuedFor,
      signaturePhrase: parsed.data.signaturePhrase,
      familyMemory: parsed.data.familyMemory,
      photoUrl: parsed.data.photoUrl,
    },
    access.accessToken,
  );
  return story
    ? Response.json(story)
    : Response.json({ error: "Выпуск не найден." }, { status: 404 });
}
