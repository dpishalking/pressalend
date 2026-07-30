import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/server/http/route-helpers";

const querySchema = z.object({ status: z.string().max(50).optional(), take: z.coerce.number().int().min(1).max(100).default(50) });

export async function GET(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const parsed = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return Response.json({ error: "Некорректные фильтры." }, { status: 400 });
  const stories = await prisma.story.findMany({
    where: parsed.data.status ? { status: parsed.data.status } : undefined,
    include: {
      recipient: true,
      lead: { select: { id: true, score: true, temperature: true, status: true } },
      facts: { select: { id: true, title: true, isHidden: true } },
      _count: { select: { facts: true } },
    },
    orderBy: { createdAt: "desc" },
    take: parsed.data.take,
  });
  return Response.json({
    stories: stories.map((story) => {
      const { publicToken, deleteToken, ...safe } = story;
      void deleteToken;
      return { ...safe, accessToken: publicToken };
    }),
  });
}
