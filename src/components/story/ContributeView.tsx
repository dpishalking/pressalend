"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox, Input, Textarea } from "@/components/ui/Fields";
import { analyticsEvents, trackClientEvent } from "@/lib/analytics/events";

export function ContributeView({ token }: { token: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [invite, setInvite] = useState<{
    recipientDisplayName?: string;
    submitted?: boolean;
    status?: string;
  } | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "unavailable" | "done">("idle");

  useEffect(() => {
    fetch(`/api/contribute/${token}`)
      .then(async (response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => {
        setInvite(data);
        setDone(Boolean(data.submitted));
      })
      .catch(() => setInvite(null))
      .finally(() => setLoading(false));
  }, [token]);

  async function uploadPhoto(file?: File) {
    if (!file) return;
    setUploadState("uploading");
    try {
      const payload = new FormData();
      payload.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: payload });
      if (!response.ok) {
        setUploadState("unavailable");
        return;
      }
      const data = (await response.json()) as { url?: string };
      if (data.url) {
        setPhotoUrl(data.url);
        setUploadState("done");
      } else setUploadState("unavailable");
    } catch {
      setUploadState("unavailable");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    if (!data.get("consent")) {
      setError("Нужно согласие на использование материала.");
      return;
    }
    const response = await fetch(`/api/contribute/${token}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        inviteToken: token,
        authorName: data.get("authorName"),
        relationship: data.get("relationship"),
        text: data.get("text"),
        photoUrl: photoUrl || undefined,
        consent: true,
      }),
    });
    if (!response.ok) {
      setError("Не удалось отправить воспоминание.");
      return;
    }
    trackClientEvent(analyticsEvents.contributionSubmitted, { hasPhoto: Boolean(photoUrl) });
    setDone(true);
  }

  if (loading) {
    return (
      <main className="paper-texture grid min-h-screen place-items-center px-5">
        <p className="font-serif text-3xl">Открываем приглашение…</p>
      </main>
    );
  }

  if (!invite) {
    return (
      <main className="paper-texture grid min-h-screen place-items-center px-5 text-center">
        <div>
          <p className="font-serif text-4xl">Приглашение не найдено</p>
          <Link className="mt-5 inline-block underline" href="/">
            На главную
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="paper-texture min-h-screen px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-xl">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Семейное участие</p>
        <h1 className="font-serif mt-3 text-4xl">
          Воспоминание для выпуска {invite.recipientDisplayName ?? ""}
        </h1>
        <p className="mt-3 text-[var(--muted)]">
          Можно добавить одно воспоминание и одну фотографию. Материал попадёт в выпуск только после
          подтверждения автора.
        </p>
        {done ? (
          <p className="mt-8 text-[var(--success)]">
            Спасибо! Воспоминание отправлено и ждёт подтверждения автора выпуска.
          </p>
        ) : (
          <form className="mt-8 grid gap-4" onSubmit={(event) => void submit(event)}>
            <Input required name="authorName" label="Ваше имя" />
            <Input required name="relationship" label="Кем вы приходитесь герою выпуска" />
            <Textarea required name="text" label="Одно воспоминание" />
            <label className="grid gap-1.5 text-sm font-semibold">
              Одна фотография (необязательно)
              <input
                className="block min-h-11 text-sm font-normal"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => void uploadPhoto(event.target.files?.[0])}
              />
              {uploadState === "uploading" ? (
                <span className="font-normal text-[var(--muted)]">Загружаем…</span>
              ) : null}
              {uploadState === "unavailable" ? (
                <span className="font-normal text-[var(--muted)]">Фото временно недоступно.</span>
              ) : null}
            </label>
            <Checkbox
              name="consent"
              label="Даю согласие на использование этого материала в семейном выпуске"
            />
            {error ? <p className="text-sm text-[var(--accent)]">{error}</p> : null}
            <Button type="submit">Отправить воспоминание</Button>
          </form>
        )}
      </div>
    </main>
  );
}
