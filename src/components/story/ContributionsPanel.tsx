"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { analyticsEvents, trackClientEvent } from "@/lib/analytics/events";
import { withStoryAccess } from "@/lib/story-access-client";

type Contribution = {
  id: string;
  inviteToken: string;
  authorName?: string;
  relationship?: string;
  text?: string;
  photoUrl?: string;
  status: string;
};

export function ContributionsPanel({
  slug,
  hasContact,
  onRequireContact,
  initial,
}: {
  slug: string;
  hasContact: boolean;
  onRequireContact: (reason: string) => void;
  initial: Contribution[];
}) {
  const [items, setItems] = useState(initial);
  const [inviteUrl, setInviteUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function invite() {
    if (!hasContact) return onRequireContact("relative_invite");
    setBusy(true);
    setError("");
    const response = await fetch(`/api/stories/${slug}/contributions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withStoryAccess(slug, { action: "invite" })),
    });
    setBusy(false);
    if (!response.ok) {
      setError("Не удалось создать приглашение.");
      return;
    }
    const data = (await response.json()) as { inviteUrl?: string; inviteToken?: string; contributionId?: string };
    setInviteUrl(data.inviteUrl ?? "");
    if (data.contributionId && data.inviteToken) {
      setItems((current) => [
        {
          id: data.contributionId!,
          inviteToken: data.inviteToken!,
          status: "pending",
        },
        ...current,
      ]);
    }
    trackClientEvent(analyticsEvents.relativeInvited);
  }

  async function decide(contributionId: string, decision: "approved" | "rejected") {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/stories/${slug}/contributions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withStoryAccess(slug, { contributionId, decision })),
    });
    setBusy(false);
    if (!response.ok) {
      setError("Не удалось обновить статус.");
      return;
    }
    setItems((current) =>
      current.map((item) => (item.id === contributionId ? { ...item, status: decision } : item)),
    );
    if (decision === "approved") trackClientEvent(analyticsEvents.contributionApproved);
  }

  const submitted = items.filter((item) => item.text);
  const approved = submitted.filter((item) => item.status === "approved");

  return (
    <section className="story-reveal section-rule py-8">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Воспоминания семьи</p>
      <h2 className="font-serif mt-2 text-3xl">Пригласите родственника</h2>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        Родственник сможет добавить одно воспоминание без регистрации. В выпуск оно попадёт только после
        вашего подтверждения.
      </p>
      <Button className="mt-5" disabled={busy} onClick={() => void invite()}>
        Создать приватное приглашение
      </Button>
      {inviteUrl ? <p className="mt-3 break-all text-sm">{inviteUrl}</p> : null}
      {error ? <p className="mt-3 text-sm text-[var(--accent)]">{error}</p> : null}

      {submitted.length ? (
        <div className="mt-8 space-y-4">
          {submitted.map((item) => (
            <article key={item.id} className="research-card">
              <p className="text-xs uppercase tracking-widest text-[var(--muted)]">
                {item.status === "approved"
                  ? "Подтверждено"
                  : item.status === "rejected"
                    ? "Отклонено"
                    : "Ожидает решения"}
              </p>
              <h3 className="font-serif mt-2 text-2xl">
                {item.authorName ?? "Родственник"}
                {item.relationship ? ` · ${item.relationship}` : ""}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{item.text}</p>
              {item.status === "pending" ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button disabled={busy} onClick={() => void decide(item.id, "approved")}>
                    Подтвердить
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => void decide(item.id, "rejected")}
                  >
                    Отклонить
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      {approved.length ? (
        <p className="mt-5 text-sm text-[var(--muted)]">
          В итоговый выпуск включено воспоминаний: {approved.length}.
        </p>
      ) : null}
    </section>
  );
}
