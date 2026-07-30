import { prisma } from "@/lib/db/prisma";
import { sendCrmWebhook, sendTelegramNotification } from "@/lib/webhooks/dispatch";
import { requireAdmin } from "@/server/http/route-helpers";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;
  const job = await prisma.webhookJob.findUnique({ where: { id: (await params).id } });
  if (!job) return Response.json({ error: "Задача не найдена." }, { status: 404 });
  const payload = job.payload as Record<string, unknown>;
  const sent = job.eventType === "telegram"
    ? await sendTelegramNotification(typeof payload.text === "string" ? payload.text : "", prisma)
    : await sendCrmWebhook(payload, prisma);
  await prisma.webhookJob.update({ where: { id: job.id }, data: { attempts: { increment: 1 }, status: sent ? "sent" : "pending", lastError: sent ? null : "Retry failed", nextAttemptAt: sent ? null : new Date(Date.now() + 60_000) } });
  return Response.json({ ok: sent });
}
