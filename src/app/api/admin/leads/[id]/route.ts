import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { sanitizeText } from "@/lib/security/sanitize";
import { requireAdmin } from "@/server/http/route-helpers";

const updateSchema = z.object({
  status: z.string().trim().min(1).max(50).optional(),
  managerComment: z.string().max(1_000).nullable().optional(),
  temperature: z.enum(["cold", "interested", "warm", "hot"]).optional(),
});

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const lead = await prisma.lead.findUnique({
    where: { id: (await params).id },
    include: { recipients: true, stories: { include: { facts: true } }, storyEvents: true },
  });
  if (!lead) return Response.json({ error: "Лид не найден." }, { status: 404 });
  return Response.json({
    ...lead,
    stories: lead.stories.map((story) => {
      const { publicToken, deleteToken, ...safe } = story;
      void deleteToken;
      return { ...safe, accessToken: publicToken };
    }),
  });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Некорректные данные." }, { status: 400 });
  const data = { ...parsed.data, ...(parsed.data.managerComment !== undefined ? { managerComment: parsed.data.managerComment ? sanitizeText(parsed.data.managerComment) : null } : {}) };
  try {
    return Response.json(await prisma.lead.update({ where: { id: (await params).id }, data }));
  } catch {
    return Response.json({ error: "Лид не найден." }, { status: 404 });
  }
}
