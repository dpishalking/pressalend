import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

type ComponentStatus = "ok" | "degraded" | "error";

export async function GET() {
  let database: ComponentStatus = "ok";
  let webhookQueue: ComponentStatus = "ok";

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    database = "error";
  }

  try {
    const failed = await prisma.webhookJob.findFirst({
      where: { status: "failed" },
      select: { id: true },
    });
    // Presence of failed jobs is degraded, not a hard outage.
    if (failed) webhookQueue = "degraded";
  } catch {
    webhookQueue = database === "error" ? "error" : "degraded";
  }

  const status: ComponentStatus =
    database === "error" ? "error" : webhookQueue === "degraded" ? "degraded" : "ok";

  return Response.json(
    {
      status,
      database,
      webhookQueue,
      ts: new Date().toISOString(),
    },
    { status: database === "error" ? 503 : 200 },
  );
}
