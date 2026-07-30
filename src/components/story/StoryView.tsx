"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/Fields";
import { analyticsEvents, trackClientEvent, trackServerStoryEvent } from "@/lib/analytics/events";
import { recommendGifts } from "@/lib/gifts/recommend";
import { storyApiUrl, withStoryAccess } from "@/lib/story-access-client";
import { NarrativeChapters } from "@/components/story/NarrativeChapters";
import { PersonalLayerSection, type PersonalLayerData } from "@/components/story/PersonalLayer";
import { ContributionsPanel } from "@/components/story/ContributionsPanel";
import { ShareCardsPanel } from "@/components/story/ShareCards";
import { HookQuote, ResearchPulse } from "@/components/story/StoryResearch";
import type { NarrativeChapter } from "@/types/source-fact";

type Fact = {
  id?: string;
  category?: string;
  title: string;
  summary: string;
  exactness?: string;
  sourceName?: string;
  sourceUrl?: string;
  eventDate?: string;
  imageUrl?: string;
};

type Story = {
  slug: string;
  status?: string;
  accessMode?: "owner" | "share";
  shareEnabled?: boolean;
  recipient?: {
    name?: string;
    displayName?: string;
    birthDate?: string;
    city?: string;
    countryName?: string;
    relationship?: string;
    occasion?: string;
  };
  generatedContent?: {
    headline?: string;
    subtitle?: string;
    atmosphere?: string;
    chapters?: NarrativeChapter[];
  };
  facts?: Fact[];
  personalLayer?: PersonalLayerData | null;
  contributions?: Array<{
    id: string;
    authorName?: string;
    relationship?: string;
    text?: string;
    photoUrl?: string;
    status: string;
  }>;
  isPublic?: boolean;
  hasContact?: boolean;
};

function LeadCaptureForm({
  slug,
  onSuccess,
  onCancel,
}: {
  slug: string;
  onSuccess: () => void;
  onCancel?: () => void;
}) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!data.get("consentPersonalData")) {
      return setError("Нужно согласие на обработку персональных данных.");
    }
    const response = await fetch(`/api/stories/${slug}/lead`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        withStoryAccess(slug, {
          contactName: data.get("contactName"),
          contact: data.get("contact"),
          preferredContactMethod: data.get("preferredContactMethod"),
          consentPersonalData: true,
          consentMarketing: Boolean(data.get("consentMarketing")),
        }),
      ),
    });
    if (!response.ok) return setError("Не удалось сохранить контакт. Попробуйте ещё раз.");
    trackClientEvent(analyticsEvents.leadSubmitted, {
      method: String(data.get("preferredContactMethod")),
    });
    setSent(true);
    window.setTimeout(() => onSuccess(), 600);
  }

  return (
    <div>
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Сохранить выпуск</p>
      <h2 className="font-serif mt-2 text-3xl sm:text-4xl">
        Выпуск готов. Куда отправить приватную ссылку, чтобы он не потерялся?
      </h2>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        Контакт передаётся редакции Retro Pressa, чтобы вернуть вам приватную ссылку на выпуск и связаться
        по запросу печатного подарка. Мы не скрываем эту передачу и не используем контакт без вашего согласия.
      </p>
      {sent ? (
        <p className="mt-5 text-[var(--success)]">Спасибо! Приватная ссылка сохранена за вашим контактом.</p>
      ) : (
        <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <Input required name="contactName" label="Как вас зовут" />
          <Input required name="contact" label="Телефон или e-mail" />
          <Select name="preferredContactMethod" label="Предпочтительный способ связи">
            <option value="phone">Телефон</option>
            <option value="email">E-mail</option>
            <option value="telegram">Telegram</option>
            <option value="whatsapp">WhatsApp</option>
          </Select>
          <div className="sm:col-span-2 space-y-2">
            <Checkbox
              name="consentPersonalData"
              label="Даю согласие на обработку персональных данных для сохранения выпуска и связи по нему"
            />
            <Checkbox name="consentMarketing" label="Хочу получать предложения Retro Pressa" />
            {error ? <p className="mt-2 text-sm text-[var(--accent)]">{error}</p> : null}
          </div>
          <div className="sm:col-span-2 flex flex-wrap gap-3">
            <Button className="sm:w-max" type="submit">
              Сохранить приватную ссылку
            </Button>
            {onCancel ? (
              <Button type="button" variant="ghost" onClick={onCancel}>
                Позже
              </Button>
            ) : null}
          </div>
        </form>
      )}
    </div>
  );
}

function ShareActions({
  story,
  hasContact,
  onRequireContact,
}: {
  story: Story;
  hasContact: boolean;
  onRequireContact: (reason: string) => void;
}) {
  const url = typeof window === "undefined" ? "" : window.location.href;

  function downloadCover() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.fillStyle = "#F4EEDF";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#191714";
    context.lineWidth = 4;
    context.strokeRect(54, 54, 972, 1242);
    context.fillStyle = "#7A1E25";
    context.font = "bold 36px serif";
    context.fillText("PERSONAL EDITION", 100, 130);
    context.fillStyle = "#191714";
    context.font = "bold 96px serif";
    context.fillText("Retro Pressa", 100, 270);
    context.font = "bold 64px serif";
    const title = String(story.generatedContent?.headline ?? "Мир в день рождения");
    title.match(/.{1,22}(\s|$)/g)?.slice(0, 5).forEach((line, index) => {
      context.fillText(line.trim(), 100, 440 + index * 78);
    });
    const link = document.createElement("a");
    link.download = "retro-pressa-cover.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    trackClientEvent(analyticsEvents.storyDownloaded);
  }

  async function share() {
    if (navigator.share) await navigator.share({ title: "Retro Pressa", url });
    else await navigator.clipboard.writeText(url);
    trackClientEvent(analyticsEvents.storyShared);
  }

  return (
    <div className="no-print flex flex-wrap gap-2">
      <Button
        variant="secondary"
        onClick={() => {
          if (!hasContact) return onRequireContact("save");
          void share();
        }}
      >
        Поделиться
      </Button>
      <Button
        variant="ghost"
        onClick={() => {
          if (!hasContact) return onRequireContact("private_link");
          void navigator.clipboard.writeText(url);
        }}
      >
        Скопировать приватную ссылку
      </Button>
      <Button variant="ghost" onClick={downloadCover}>
        Скачать обложку
      </Button>
      <button
        type="button"
        className="inline-flex min-h-11 items-center px-3 text-sm underline underline-offset-4"
        onClick={() => {
          if (!hasContact) return onRequireContact("send_relatives");
          window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}`, "_blank", "noreferrer");
        }}
      >
        Отправить родственникам
      </button>
      <button
        type="button"
        className="inline-flex min-h-11 items-center px-3 text-sm underline underline-offset-4"
        onClick={() => {
          if (!hasContact) return onRequireContact("pdf");
          window.location.href = `/story/${story.slug}/print`;
        }}
      >
        Печать / PDF
      </button>
    </div>
  );
}

function CoverFrontPage({
  story,
  name,
  date,
  onOpen,
}: {
  story: Story;
  name: string;
  date: string;
  onOpen: () => void;
}) {
  const headline = String(story.generatedContent?.headline ?? `Первый выпуск жизни ${name}`);
  const subtitle = String(story.generatedContent?.subtitle ?? "");
  const facts = story.facts ?? [];
  const coverCards = (story.generatedContent?.chapters?.find((chapter) => chapter.id === "cover")?.cards ??
    []) as Fact[];
  const fromFacts = (category: string) =>
    coverCards.find((fact) => fact.category === category) ??
    facts.find((fact) => fact.category === category && fact.sourceUrl);
  const mainEvent = fromFacts("history");
  const weather = fromFacts("weather");
  const culture = fromFacts("movie") ?? fromFacts("music");
  const price = fromFacts("price");

  return (
    <section className="story-reveal border-y-2 border-[var(--ink)] py-8">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--accent)]">Первая полоса</p>
      <p className="mt-3 text-sm uppercase tracking-[0.16em] text-[var(--muted)]">{date}</p>
      <h1 className="font-serif mt-4 text-4xl leading-tight sm:text-6xl">{headline}</h1>
      <p className="font-serif mt-4 text-2xl">Для {name}</p>
      {subtitle ? <p className="mt-4 max-w-2xl text-lg text-[var(--muted)]">{subtitle}</p> : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {mainEvent ? (
          <article className="research-card sm:col-span-2">
            <span className="badge-exact">Главное событие</span>
            <h2 className="font-serif mt-3 text-2xl">{mainEvent.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{mainEvent.summary}</p>
            {mainEvent.sourceUrl ? (
              <a className="mt-3 inline-block text-sm underline" href={mainEvent.sourceUrl} target="_blank" rel="noreferrer">
                Источник: {mainEvent.sourceName}
              </a>
            ) : null}
          </article>
        ) : null}
        {weather ? (
          <article className="research-card">
            <span className="badge-exact">Погода</span>
            <h3 className="font-serif mt-3 text-xl">{weather.title}</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">{weather.summary}</p>
          </article>
        ) : null}
        {culture ? (
          <article className="research-card">
            <span className="badge-exact">Культура</span>
            <h3 className="font-serif mt-3 text-xl">{culture.title}</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">{culture.summary}</p>
          </article>
        ) : null}
        {price ? (
          <article className="research-card sm:col-span-2">
            <span className="badge-exact">Цены эпохи</span>
            <h3 className="font-serif mt-3 text-xl">{price.title}</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">{price.summary}</p>
          </article>
        ) : null}
      </div>

      <Button className="mt-8 w-full sm:w-auto" onClick={onOpen}>
        Открыть выпуск
      </Button>
    </section>
  );
}

export function StoryView({ slug, printable = false }: { slug: string; printable?: boolean }) {
  const [story, setStory] = useState<Story | null>(null);
  const [loading, setLoading] = useState(true);
  const [giftOpen, setGiftOpen] = useState(false);
  const [coverOpen, setCoverOpen] = useState(false);
  const [personalLayer, setPersonalLayer] = useState<PersonalLayerData | null>(null);
  const [hasContact, setHasContact] = useState(false);
  const [leadOpen, setLeadOpen] = useState(false);
  const [leadReason, setLeadReason] = useState("save");

  useEffect(() => {
    fetch(storyApiUrl(slug))
      .then(async (response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => {
        const next = (data.story ?? data) as Story;
        setStory(next);
        setPersonalLayer(next.personalLayer ?? null);
        setHasContact(Boolean(next.hasContact));
        trackClientEvent(analyticsEvents.storyViewed, { status: next.status ?? "unknown" });
      })
      .catch(() => setStory(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <main className="paper-texture grid min-h-screen place-items-center px-5 text-center">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Редакция за работой</p>
          <p className="font-serif mt-3 text-3xl">Собираем выпуск…</p>
        </div>
      </main>
    );
  }

  if (!story) {
    return (
      <main className="paper-texture grid min-h-screen place-items-center px-5 text-center">
        <div>
          <p className="font-serif text-4xl">Выпуск не найден</p>
          <Link className="mt-5 inline-block underline" href="/">
            Вернуться на главную
          </Link>
        </div>
      </main>
    );
  }

  const isOwner = story.accessMode !== "share";
  const name = story.recipient?.name ?? story.recipient?.displayName ?? "Для вас";
  const birthDate = isOwner ? story.recipient?.birthDate : undefined;
  const date = birthDate
    ? new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(birthDate))
    : "Специальный выпуск";
  const headline = String(story.generatedContent?.headline ?? `Мир в день рождения ${name}`);
  const subtitle = String(story.generatedContent?.subtitle ?? "");
  const atmosphere = String(story.generatedContent?.atmosphere ?? "");
  const facts = story.facts ?? [];
  const showCoverFirst = isOwner && !coverOpen && !printable;

  function requireContact(reason: string) {
    setLeadReason(reason);
    setLeadOpen(true);
    trackClientEvent(analyticsEvents.leadFormOpened, { reason });
    void trackServerStoryEvent(slug, "lead_form_opened", { reason });
  }

  function openGift() {
    if (!hasContact) return requireContact("gift");
    setGiftOpen(true);
    trackClientEvent(analyticsEvents.giftCtaClicked);
    trackClientEvent(analyticsEvents.originalNewspaperRequested);
    void trackServerStoryEvent(slug, "original_newspaper_requested");
  }

  return (
    <main className="paper-texture min-h-screen px-4 py-5 sm:px-8">
      <article className="mx-auto max-w-4xl">
        <header className="newspaper-rule flex justify-between text-xs uppercase tracking-widest">
          <span>Retro Pressa</span>
          <span>Специальный выпуск</span>
          <span>{date}</span>
        </header>

        {showCoverFirst ? (
          <CoverFrontPage
            story={story}
            name={name}
            date={date}
            onOpen={() => {
              setCoverOpen(true);
              trackClientEvent(analyticsEvents.coverRevealed);
              void trackServerStoryEvent(slug, "cover_revealed");
            }}
          />
        ) : (
          <>
        <section className="story-reveal py-10">
          <p className="text-sm uppercase tracking-[0.18em] text-[var(--accent)]">
            {isOwner ? story.recipient?.city : null}
            {isOwner && story.recipient?.countryName ? `, ${story.recipient.countryName}` : ""}
          </p>
          <p className="mt-3 text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
            Первый выпуск жизни
          </p>
          <h1 className="font-serif mt-4 text-5xl leading-[0.95] sm:text-7xl">{headline}</h1>
          {subtitle ? <p className="font-serif mt-5 max-w-2xl text-2xl text-[var(--muted)]">{subtitle}</p> : null}
          <p className="mt-4 text-lg">Личный выпуск для {name}</p>
          {!printable ? (
            <div className="mt-7 space-y-3">
              <ShareActions
                story={story}
                hasContact={!isOwner || hasContact}
                onRequireContact={requireContact}
              />
              {isOwner ? (
                <SharePublishControls
                  slug={slug}
                  enabled={Boolean(story.shareEnabled)}
                  hasContact={hasContact}
                  onRequireContact={requireContact}
                />
              ) : null}
              {isOwner && !hasContact ? (
                <Button variant="secondary" onClick={() => requireContact("save")}>
                  Сохранить выпуск
                </Button>
              ) : null}
            </div>
          ) : (
            <Button className="no-print mt-7" onClick={() => window.print()}>
              Сохранить как PDF
            </Button>
          )}
        </section>

        <ResearchPulse
          name={name}
          birthDate={birthDate}
          city={isOwner ? story.recipient?.city : undefined}
          countryName={isOwner ? story.recipient?.countryName : undefined}
          facts={facts}
        />

        <HookQuote text={atmosphere.slice(0, 900)} />

        <NarrativeChapters
          slug={slug}
          chapters={story.generatedContent?.chapters ?? []}
          unlocked
        />

        {isOwner ? (
          <PersonalLayerSection
            slug={slug}
            name={name}
            personalLayer={personalLayer}
            onSaved={setPersonalLayer}
          />
        ) : personalLayer?.familyColumn ? (
          <PersonalLayerSection
            slug={slug}
            name={name}
            personalLayer={personalLayer}
            onSaved={setPersonalLayer}
          />
        ) : null}

        {isOwner ? (
          <ContributionsPanel
            slug={slug}
            hasContact={hasContact}
            onRequireContact={requireContact}
            initial={story.contributions ?? []}
          />
        ) : null}

        {isOwner ? (
          <ShareCardsPanel
            slug={slug}
            hasContact={hasContact}
            onRequireContact={requireContact}
            onRequestPublicShare={async () => {
              const response = await fetch(`/api/stories/${slug}/share`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(withStoryAccess(slug, { action: "publish" })),
              });
              if (!response.ok) return null;
              const data = (await response.json()) as { shareUrl?: string };
              return data.shareUrl ?? null;
            }}
          />
        ) : null}

        {isOwner && leadOpen ? (
          <section className="story-reveal mt-8 border-y-2 border-[var(--ink)] bg-[color-mix(in_srgb,var(--accent)_6%,var(--paper))] py-8">
            <LeadCaptureForm
              slug={slug}
              onCancel={() => setLeadOpen(false)}
              onSuccess={() => {
                setHasContact(true);
                setLeadOpen(false);
                if (leadReason === "gift") setGiftOpen(true);
              }}
            />
          </section>
        ) : null}
          </>
        )}

        {isOwner && !showCoverFirst ? (
          <GiftContinuation
            slug={slug}
            story={story}
            personalLayer={personalLayer}
            facts={facts}
            openGift={openGift}
          />
        ) : null}

        {giftOpen ? <GiftModal slug={slug} close={() => setGiftOpen(false)} /> : null}
      </article>
    </main>
  );
}

function GiftContinuation({
  slug,
  story,
  personalLayer,
  facts,
  openGift,
}: {
  slug: string;
  story: Story;
  personalLayer: PersonalLayerData | null;
  facts: Fact[];
  openGift: () => void;
}) {
  useEffect(() => {
    void trackServerStoryEvent(slug, "gift_recommendation_viewed");
  }, [slug]);

  return (
          <section className="story-reveal relative mt-8 border-y-2 border-[var(--ink)] bg-[var(--paper-dark)] px-5 py-8 pb-24 sm:pb-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Подарочное продолжение</p>
            <h2 className="font-serif mt-2 text-3xl">Сохраните этот день не только на экране</h2>
            <p className="mt-3 max-w-xl text-[var(--muted)]">
              Retro Pressa может найти оригинальный выпуск газеты за дату рождения и оформить его как
              подарок с персональной обложкой.
            </p>
            <div className="no-print mt-5 flex flex-wrap gap-3">
              <Button onClick={openGift}>Проверить газету за эту дату</Button>
              <Link
                href="/examples"
                onClick={() => trackClientEvent(analyticsEvents.examplesClicked)}
                className="inline-flex min-h-11 items-center underline underline-offset-4"
              >
                Посмотреть примеры
              </Link>
            </div>
            <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--paper)] p-3 sm:hidden">
              <Button className="w-full" onClick={openGift}>
                Проверить газету за эту дату
              </Button>
            </div>
            {(() => {
              const approvedMemories = (story.contributions ?? []).filter(
                (item) => item.status === "approved" && item.text,
              ).length;
              const personalCount = (personalLayer?.familyColumn ? 1 : 0) + approvedMemories;
              const alts = recommendGifts({
                relationship: (story.recipient?.relationship as "other") ?? "other",
                occasion: (story.recipient?.occasion as "birthday") ?? "birthday",
                desiredReaction: ["touching"],
                urgency: "month",
                hasCover: true,
                historyFactCount: facts.filter((fact) => fact.category === "history").length,
                familyMemoryCount: personalCount,
                photoCount:
                  (personalLayer?.photoUrl ? 1 : 0) +
                  (story.contributions ?? []).filter((item) => item.photoUrl).length,
                hasOriginalNewspaperInterest: true,
              });
              if (!alts.length) return null;
              return (
                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <p className="sm:col-span-2 text-xs uppercase tracking-[0.2em] text-[var(--accent)]">
                    Рекомендации по собранным материалам
                  </p>
                  {alts.map((gift) => (
                    <article key={gift.id} className="research-card">
                      <h3 className="font-serif text-xl">{gift.title}</h3>
                      <p className="mt-2 text-sm text-[var(--muted)]">{gift.reason}</p>
                      {gift.stillNeeded.length ? (
                        <p className="mt-2 text-sm text-[var(--muted)]">
                          Пока не хватает: {gift.stillNeeded.join(", ")}.
                        </p>
                      ) : null}
                      <p className="mt-2 text-sm">{gift.nextStep}</p>
                    </article>
                  ))}
                </div>
              );
            })()}
          </section>
  );
}

function SharePublishControls({
  slug,
  enabled,
  hasContact,
  onRequireContact,
}: {
  slug: string;
  enabled: boolean;
  hasContact: boolean;
  onRequireContact: (reason: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [error, setError] = useState("");

  async function publish() {
    if (!hasContact) return onRequireContact("public_share");
    setBusy(true);
    setError("");
    const response = await fetch(`/api/stories/${slug}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withStoryAccess(slug, { action: "publish" })),
    });
    setBusy(false);
    if (!response.ok) return setError("Не удалось создать публичную ссылку.");
    const data = (await response.json()) as { shareUrl?: string };
    setShareUrl(data.shareUrl ?? "");
  }

  async function revoke() {
    setBusy(true);
    setError("");
    const response = await fetch(`/api/stories/${slug}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withStoryAccess(slug, { action: "revoke" })),
    });
    setBusy(false);
    if (!response.ok) return setError("Не удалось отозвать ссылку.");
    setShareUrl("");
  }

  return (
    <div className="no-print rounded-none border border-[var(--border)] p-3 text-sm">
      <p className="font-semibold">Публичная ссылка</p>
      <p className="mt-1 text-[var(--muted)]">
        По умолчанию выпуск приватный. Публичную ссылку можно создать и отозвать в любой момент.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" disabled={busy} onClick={() => void publish()}>
          {enabled || shareUrl ? "Обновить публичную ссылку" : "Создать публичную ссылку"}
        </Button>
        {enabled || shareUrl ? (
          <Button variant="ghost" disabled={busy} onClick={() => void revoke()}>
            Отозвать
          </Button>
        ) : null}
      </div>
      {shareUrl ? <p className="mt-2 break-all text-xs">{shareUrl}</p> : null}
      {error ? <p className="mt-2 text-[var(--accent)]">{error}</p> : null}
    </div>
  );
}

function GiftModal({ slug, close }: { slug: string; close: () => void }) {
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const response = await fetch(`/api/stories/${slug}/gift-request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        withStoryAccess(slug, {
          ...Object.fromEntries(data),
          preferredContactMethod: data.get("contactMethod"),
          selectedProduct: "newspaper",
        }),
      ),
    });
    if (response.ok) {
      trackClientEvent(analyticsEvents.giftRequestSubmitted);
      setSent(true);
    }
  }

  return (
    <div className="no-print fixed inset-0 z-10 grid place-items-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg bg-[var(--paper)] p-6 shadow-xl">
        <div className="flex justify-between gap-4">
          <h2 className="font-serif text-3xl">Запросить подарок</h2>
          <button className="min-h-11 min-w-11" onClick={close} aria-label="Закрыть">
            ×
          </button>
        </div>
        {sent ? (
          <p className="mt-5 text-[var(--success)]">Спасибо! Редакция свяжется с вами.</p>
        ) : (
          <form className="mt-5 grid gap-4" onSubmit={submit}>
            <Input required name="deliveryCountry" label="Страна доставки" />
            <Input required name="deliveryCity" label="Город доставки" />
            <Input required type="date" name="occasionDate" label="Дата события" />
            <Select required name="contactMethod" label="Как связаться">
              <option value="telegram">Telegram</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="email">Email</option>
              <option value="phone">Телефон</option>
            </Select>
            <Textarea name="comment" label="Комментарий (необязательно)" />
            <Button type="submit">Отправить запрос</Button>
          </form>
        )}
      </div>
    </div>
  );
}
