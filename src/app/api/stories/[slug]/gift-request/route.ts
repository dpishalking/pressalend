import { giftRequestSchema } from "@/lib/validation/schemas";
import { getStoryAccessFromRequest, limited, parseJson } from "@/server/http/route-helpers";
import { submitGiftRequest } from "@/server/services/story-generator";
import { z } from "zod";

const schema = giftRequestSchema.extend({
  access: z.string().trim().min(8).max(128).optional(),
  accessToken: z.string().trim().min(8).max(128).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = limited(request, "gift-request", 5);
  if (rateLimited) return rateLimited;
  const parsed = await parseJson(request, schema);
  if ("response" in parsed) return parsed.response;
  const access = getStoryAccessFromRequest(request, parsed.data);
  const gift = {
    deliveryCountry: parsed.data.deliveryCountry,
    deliveryCity: parsed.data.deliveryCity,
    occasionDate: parsed.data.occasionDate,
    contactMethod: parsed.data.contactMethod,
    preferredContactMethod: parsed.data.preferredContactMethod,
    comment: parsed.data.comment,
    selectedProduct: parsed.data.selectedProduct,
    giftInterest: parsed.data.giftInterest,
  };
  const story = await submitGiftRequest((await params).slug, gift, access.accessToken);
  return story
    ? Response.json(story)
    : Response.json({ error: "Выпуск не найден." }, { status: 404 });
}
