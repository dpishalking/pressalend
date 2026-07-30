import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/server/http/route-helpers";

const approvalSchema = z.object({ isApproved: z.boolean() });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const parsed = approvalSchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Некорректные данные." }, { status: 400 });
  try {
    return Response.json(await prisma.curatedEntry.update({ where: { id: (await params).id }, data: parsed.data }));
  } catch {
    return Response.json({ error: "Запись не найдена." }, { status: 404 });
  }
}
