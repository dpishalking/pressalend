"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Fields";
import { analyticsEvents, trackClientEvent, trackServerStoryEvent } from "@/lib/analytics/events";
import { withStoryAccess } from "@/lib/story-access-client";

export type PersonalLayerData = {
  valuedFor?: string;
  signaturePhrase?: string;
  familyMemory?: string;
  photoUrl?: string;
  personalHeadline?: string;
  quoteOfIssue?: string;
  familyColumn?: string;
};

export function PersonalLayerSection({
  slug,
  name,
  personalLayer,
  onSaved,
}: {
  slug: string;
  name: string;
  personalLayer?: PersonalLayerData | null;
  onSaved: (next: PersonalLayerData) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [started, setStarted] = useState(Boolean(personalLayer));
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "unavailable" | "done">("idle");
  const [photoUrl, setPhotoUrl] = useState(personalLayer?.photoUrl ?? "");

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
      } else {
        setUploadState("unavailable");
      }
    } catch {
      setUploadState("unavailable");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const response = await fetch(`/api/stories/${slug}/personal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        withStoryAccess(slug, {
          valuedFor: data.get("valuedFor"),
          signaturePhrase: data.get("signaturePhrase"),
          familyMemory: data.get("familyMemory"),
          photoUrl: photoUrl || undefined,
        }),
      ),
    });
    setBusy(false);
    if (!response.ok) {
      setError("Не удалось сохранить воспоминания. Попробуйте ещё раз.");
      return;
    }
    const payload = (await response.json()) as { personalLayer?: PersonalLayerData };
    trackClientEvent(analyticsEvents.personalLayerCompleted, { hasPhoto: Boolean(photoUrl) });
    onSaved(payload.personalLayer ?? {});
  }

  if (personalLayer?.familyColumn) {
    return (
      <section className="story-reveal section-rule border-y-2 border-[var(--ink)] py-8">
        <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Воспоминания семьи</p>
        <h2 className="font-serif mt-2 text-3xl sm:text-4xl">
          {personalLayer.personalHeadline ?? `История ${name}`}
        </h2>
        {personalLayer.quoteOfIssue ? (
          <blockquote className="font-serif mt-6 border-l-2 border-[var(--accent)] pl-4 text-2xl leading-snug">
            «{personalLayer.quoteOfIssue}»
            <cite className="mt-2 block text-sm not-italic uppercase tracking-widest text-[var(--muted)]">
              Цитата номера
            </cite>
          </blockquote>
        ) : null}
        <p className="mt-6 max-w-3xl text-lg leading-relaxed">{personalLayer.familyColumn}</p>
        {personalLayer.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={personalLayer.photoUrl}
            alt={`Фотография для выпуска ${name}`}
            className="mt-6 max-h-80 w-full max-w-md object-cover"
          />
        ) : null}
        <p className="mt-6 text-sm text-[var(--muted)]">
          Этот блок отделён от исторических материалов: здесь только то, что рассказала семья.
        </p>
      </section>
    );
  }

  return (
    <section className="story-reveal section-rule border-y-2 border-[var(--ink)] py-8">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Воспоминания семьи</p>
      <h2 className="font-serif mt-2 text-3xl sm:text-4xl">
        Мы восстановили мир. Теперь добавим в него самого человека
      </h2>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        Три коротких ответа станут личной колонкой выпуска. Мы не придумаем черты характера и не смешаем
        воспоминания с историческими фактами.
      </p>
      {!started ? (
        <Button
          className="mt-6"
          onClick={() => {
            setStarted(true);
            trackClientEvent(analyticsEvents.personalLayerStarted);
            void trackServerStoryEvent(slug, "personal_layer_started");
          }}
        >
          Добавить воспоминания
        </Button>
      ) : (
        <form className="mt-6 grid gap-4" onSubmit={(event) => void submit(event)}>
          <Textarea
            required
            name="valuedFor"
            label="За что вы особенно его цените?"
            defaultValue={personalLayer?.valuedFor}
          />
          <Input
            required
            name="signaturePhrase"
            label="Какая его фраза сразу приходит в голову?"
            defaultValue={personalLayer?.signaturePhrase}
          />
          <Textarea
            required
            name="familyMemory"
            label="Какой случай с ним ваша семья вспоминает чаще всего?"
            defaultValue={personalLayer?.familyMemory}
          />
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
            {uploadState === "done" ? (
              <span className="font-normal text-[var(--success)]">Фотография добавлена.</span>
            ) : null}
          </label>
          {error ? <p className="text-sm text-[var(--accent)]">{error}</p> : null}
          <Button type="submit" disabled={busy}>
            Собрать семейную колонку
          </Button>
        </form>
      )}
    </section>
  );
}
