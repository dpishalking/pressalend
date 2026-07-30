import { fetchWithRetry } from "@/lib/providers/http";
import type { Prisma, PrismaClient } from "@prisma/client";

export type WebhookPayload = Record<string, unknown>;

type WebhookJobClient = Pick<PrismaClient, "webhookJob">;

function jsonHeaders(secret?: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
  };
}

export async function enqueueWebhookJob(
  type: string,
  payload: WebhookPayload,
  error?: unknown,
  client?: WebhookJobClient,
): Promise<void> {
  if (!client) return;
  try {
    await client.webhookJob.create({
      data: {
        eventType: type,
        payload: payload as Prisma.InputJsonValue,
        status: "failed",
        attempts: 1,
        lastError: error instanceof Error ? error.message.slice(0, 1_000) : "Unknown webhook error",
        nextAttemptAt: new Date(Date.now() + 15 * 60_000),
      },
    });
  } catch {
  }
}

export async function sendCrmWebhook(payload: WebhookPayload, client?: WebhookJobClient): Promise<boolean> {
  const url = process.env.CRM_WEBHOOK_URL;
  if (!url) return false;
  try {
    const response = await fetchWithRetry(url, {
      method: "POST",
      headers: jsonHeaders(process.env.CRM_WEBHOOK_SECRET),
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`CRM responded with ${response.status}`);
    return true;
  } catch (error) {
    await enqueueWebhookJob("crm", payload, error, client);
    return false;
  }
}

export async function sendTelegramNotification(text: string, client?: WebhookJobClient): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;
  const payload = { chat_id: chatId, text };
  try {
    const response = await fetchWithRetry(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: jsonHeaders(),
      body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error(`Telegram responded with ${response.status}`);
    return true;
  } catch (error) {
    await enqueueWebhookJob("telegram", payload, error, client);
    return false;
  }
}
