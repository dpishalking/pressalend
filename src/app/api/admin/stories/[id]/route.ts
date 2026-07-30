import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { createAtmosphere, createHeadline, createSubtitle } from "@/lib/ai/templates";
import { requireAdmin } from "@/server/http/route-helpers";
import type { GeneratedContent } from "@/types/source-fact";

const updateSchema = z.object({ factId: z.string().min(1).optional(), isHidden: z.boolean().optional(), regenerateText: z.boolean().optional() }).refine((value) => value.factId || value.regenerateText, "No update requested");

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Некорректные данные." }, { status: 400 });
  const id = (await params).id;
  if (parsed.data.factId) {
    const fact = await prisma.fact.updateMany({ where: { id: parsed.data.factId, storyId: id }, data: { isHidden: parsed.data.isHidden ?? true } });
    if (!fact.count) return Response.json({ error: "Факт не найден." }, { status: 404 });
  }
  if (parsed.data.regenerateText) {
    const story = await prisma.story.findUnique({ where: { id }, include: { recipient: true } });
    if (!story) return Response.json({ error: "Выпуск не найден." }, { status: 404 });
    const input = { recipientName: story.recipient.name, date: story.recipient.birthDate.toISOString().slice(0, 10), city: story.recipient.city, relationship: story.recipient.relationship };
    const content = story.generatedContent as unknown as GeneratedContent;
    await prisma.story.update({ where: { id }, data: { generatedContent: { ...content, headline: createHeadline(input), subtitle: createSubtitle(input), atmosphere: createAtmosphere(input) } } });
  }
  return Response.json({ ok: true });
}
