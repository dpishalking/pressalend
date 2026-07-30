import { leadFormSchema } from "@/lib/validation/schemas";
import { getStoryAccessFromRequest, limited, parseJson } from "@/server/http/route-helpers";
import { submitLead } from "@/server/services/story-generator";
import { z } from "zod";

const schema = leadFormSchema.extend({
  access: z.string().trim().min(8).max(128).optional(),
  accessToken: z.string().trim().min(8).max(128).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = limited(request, "lead-form", 5);
  if (rateLimited) return rateLimited;
  const parsed = await parseJson(request, schema);
  if ("response" in parsed) return parsed.response;
  if (parsed.data.honeypot) return Response.json({ ok: true });
  const access = getStoryAccessFromRequest(request, parsed.data);
  const leadForm = {
    contactName: parsed.data.contactName,
    contact: parsed.data.contact,
    preferredContactMethod: parsed.data.preferredContactMethod,
    consentPersonalData: parsed.data.consentPersonalData,
    consentMarketing: parsed.data.consentMarketing,
    honeypot: parsed.data.honeypot,
  };
  const story = await submitLead((await params).slug, leadForm, access.accessToken);
  return story
    ? Response.json(story)
    : Response.json({ error: "Выпуск не найден." }, { status: 404 });
}
