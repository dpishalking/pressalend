import { requireAdmin } from "@/server/http/route-helpers";
import { prisma } from "@/lib/db/prisma";

export async function GET(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const url = new URL(request.url);
  const fromParam = url.searchParams.get("from");
  const toParam = url.searchParams.get("to");
  const to = toParam ? new Date(toParam) : new Date();
  const from = fromParam
    ? new Date(fromParam)
    : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return Response.json({ error: "Некорректный период." }, { status: 400 });
  }

  const createdAt = { gte: from, lte: to };

  const [storiesCreated, coversRevealed, storiesActivated, leadsSubmitted, giftRequestsSubmitted] =
    await Promise.all([
      prisma.story.count({ where: { createdAt } }),
      prisma.storyEvent.count({
        where: { eventName: "cover_revealed", createdAt },
      }),
      prisma.story.count({ where: { activatedAt: createdAt } }),
      prisma.storyEvent.count({
        where: { eventName: "lead_submitted", createdAt },
      }),
      prisma.giftRequest.count({ where: { createdAt } }),
    ]);

  const activationRate = storiesCreated ? storiesActivated / storiesCreated : 0;
  const leadConversion = storiesCreated ? leadsSubmitted / storiesCreated : 0;
  const giftRequestConversion = storiesCreated ? giftRequestsSubmitted / storiesCreated : 0;

  return Response.json({
    from: from.toISOString(),
    to: to.toISOString(),
    storiesCreated,
    coversRevealed,
    storiesActivated,
    leadsSubmitted,
    giftRequestsSubmitted,
    activationRate: Number(activationRate.toFixed(4)),
    leadConversion: Number(leadConversion.toFixed(4)),
    giftRequestConversion: Number(giftRequestConversion.toFixed(4)),
  });
}
