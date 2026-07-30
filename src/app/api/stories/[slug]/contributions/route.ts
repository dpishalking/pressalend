import { contributionDecisionSchema } from "@/lib/validation/schemas";
import { getStoryAccessFromRequest, limited } from "@/server/http/route-helpers";
import {
  createContributionInvite,
  decideContribution,
} from "@/server/services/story-generator";
import { z } from "zod";

const inviteSchema = z.object({
  action: z.literal("invite"),
  access: z.string().trim().min(8).max(128).optional(),
  accessToken: z.string().trim().min(8).max(128).optional(),
});

const decisionSchema = contributionDecisionSchema.extend({
  access: z.string().trim().min(8).max(128).optional(),
  accessToken: z.string().trim().min(8).max(128).optional(),
});

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = limited(request, "contributions", 20);
  if (rateLimited) return rateLimited;
  const slug = (await params).slug;
  const raw = await request.json().catch(() => null);
  if (!raw || typeof raw !== "object") {
    return Response.json({ error: "Некорректный JSON." }, { status: 400 });
  }

  if ((raw as { action?: string }).action === "invite") {
    const parsed = inviteSchema.safeParse(raw);
    if (!parsed.success) return Response.json({ error: "Некорректные данные." }, { status: 400 });
    const access = getStoryAccessFromRequest(request, parsed.data);
    const invite = await createContributionInvite(slug, access.accessToken);
    return invite
      ? Response.json(invite)
      : Response.json({ error: "Выпуск не найден." }, { status: 404 });
  }

  const parsed = decisionSchema.safeParse(raw);
  if (!parsed.success) return Response.json({ error: "Некорректные данные." }, { status: 400 });
  const access = getStoryAccessFromRequest(request, parsed.data);
  const updated = await decideContribution(
    slug,
    parsed.data.contributionId,
    parsed.data.decision,
    access.accessToken,
  );
  return updated
    ? Response.json({ id: updated.id, status: updated.status })
    : Response.json({ error: "Вклад не найден." }, { status: 404 });
}
