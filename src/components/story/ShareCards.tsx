"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Fields";
import { analyticsEvents, trackClientEvent, trackServerStoryEvent } from "@/lib/analytics/events";
import { shareCardFormats, type ShareCardFormat } from "@/lib/story/share-cards";
import { getStoredAccessToken } from "@/lib/story-access-client";

const labels: Record<ShareCardFormat, string> = {
  birthday_day: "В день моего рождения произошло…",
  world_when_born: "Вот каким был мир, когда родился мой близкий",
  main_discovery: "Главное открытие этого выпуска",
};

export function ShareCardsPanel({
  slug,
  hasContact,
  onRequireContact,
  onRequestPublicShare,
}: {
  slug: string;
  hasContact: boolean;
  onRequireContact: (reason: string) => void;
  onRequestPublicShare: () => Promise<string | null>;
}) {
  const [format, setFormat] = useState<ShareCardFormat>("main_discovery");
  const [includeName, setIncludeName] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shareUrl, setShareUrl] = useState("");

  const previewUrl = useMemo(() => {
    const access = getStoredAccessToken(slug);
    const params = new URLSearchParams({
      format,
      includeName: includeName ? "1" : "0",
    });
    if (access) params.set("access", access);
    return `/api/stories/${slug}/share-card?${params.toString()}`;
  }, [format, includeName, slug]);

  async function downloadCard() {
    if (!hasContact) return onRequireContact("share_card");
    setBusy(true);
    setError("");
    try {
      const response = await fetch(previewUrl);
      if (!response.ok) throw new Error("download_failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `retro-pressa-${format}.png`;
      link.click();
      URL.revokeObjectURL(objectUrl);
      trackClientEvent(analyticsEvents.shareCardCreated, { format });
      void trackServerStoryEvent(slug, "share_card_created", { format });
    } catch {
      setError("Не удалось скачать карточку.");
    } finally {
      setBusy(false);
    }
  }

  async function createPublicShare() {
    if (!hasContact) return onRequireContact("public_share");
    setBusy(true);
    setError("");
    const url = await onRequestPublicShare();
    setBusy(false);
    if (!url) {
      setError("Не удалось создать публичную ссылку.");
      return;
    }
    setShareUrl(url);
    trackClientEvent(analyticsEvents.shareClicked, { format });
  }

  return (
    <section className="story-reveal section-rule py-8">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Карточки для Stories</p>
      <h2 className="font-serif mt-2 text-3xl">Поделитесь одной сильной деталью</h2>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        По умолчанию без полной даты рождения, города и контактов. Ссылка ведёт на создание своего выпуска.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {shareCardFormats.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFormat(item)}
            className={`min-h-11 border px-3 text-left text-sm ${
              format === item
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--paper)]"
                : "border-[var(--border)]"
            }`}
          >
            {labels[item]}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <Checkbox
          checked={includeName}
          onChange={(event) => setIncludeName(event.target.checked)}
          label="Разрешить показать имя на карточке"
        />
      </div>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={previewUrl}
        alt="Превью share-карточки"
        className="mt-6 max-h-[420px] w-auto border border-[var(--border)] bg-[var(--paper-dark)]"
      />

      <div className="mt-5 flex flex-wrap gap-3">
        <Button disabled={busy} onClick={() => void downloadCard()}>
          Скачать изображение
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => void createPublicShare()}>
          Создать публичную ссылку
        </Button>
        <a className="inline-flex min-h-11 items-center underline" href="/create">
          Открыть создание выпуска
        </a>
      </div>
      {shareUrl ? <p className="mt-3 break-all text-sm">{shareUrl}</p> : null}
      {error ? <p className="mt-3 text-sm text-[var(--accent)]">{error}</p> : null}
    </section>
  );
}
