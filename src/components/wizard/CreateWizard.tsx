"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Fields";
import { analyticsEvents, trackClientEvent } from "@/lib/analytics/events";
import { countries, quickCountryCodes } from "@/lib/countries";
import { storeStorySecrets } from "@/lib/story-access-client";
import { createStorySchema, type CreateStoryInput } from "@/lib/validation/schemas";

const generationMessages = [
  "Ищем события этого дня…",
  "Восстанавливаем атмосферу города…",
  "Проверяем музыку и кино…",
  "Сравниваем цены…",
  "Находим людей с той же датой рождения…",
  "Верстаем первую полосу…",
];

type WizardInput = z.input<typeof createStorySchema>;
type ProviderStatus = Record<string, "ok" | "empty" | "error" | "skipped">;

const confirmations: Array<{ key: keyof ProviderStatus | string; ok: string }> = [
  { key: "events", ok: "Найдено событие точной даты" },
  { key: "weather", ok: "Найдены данные о погоде" },
  { key: "people", ok: "Найдены известные люди" },
  { key: "movies", ok: "Найдены культурные материалы" },
  { key: "music", ok: "Найдены культурные материалы" },
  { key: "prices", ok: "Найдены ценовые материалы" },
];

export function CreateWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [message, setMessage] = useState(0);
  const [error, setError] = useState("");
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null);
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "unavailable" | "done">("idle");
  const form = useForm<WizardInput>({
    resolver: zodResolver(createStorySchema),
    defaultValues: {
      countryCode: "RU",
      countryName: "Россия",
      relationship: "other",
      occasion: "birthday",
      urgency: "just_browsing",
      desiredReaction: [],
      locale: "ru",
    },
  });

  useEffect(() => {
    if (step !== 2) return;
    const timer = window.setInterval(
      () => setMessage((current) => Math.min(current + 1, generationMessages.length - 1)),
      1400,
    );
    return () => window.clearInterval(timer);
  }, [step]);

  const countryCode = form.watch("countryCode");

  async function uploadPhoto(file?: File) {
    if (!file) return;
    setUploadState("uploading");
    try {
      const payload = new FormData();
      payload.append("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: payload });
      if (response.status === 503 || !response.ok) {
        setUploadState("unavailable");
        return;
      }
      const data = (await response.json()) as { url?: string };
      if (data.url) form.setValue("coverImageUrl", data.url);
      setUploadState(data.url ? "done" : "unavailable");
    } catch {
      setUploadState("unavailable");
    }
  }

  async function startGeneration() {
    setError("");
    setProviderStatus(null);
    setStep(2);
    setMessage(0);
    const values = form.getValues() as CreateStoryInput;
    trackClientEvent(analyticsEvents.birthDataSubmitted, {
      country: values.countryCode,
    });
    trackClientEvent(analyticsEvents.generatorStarted, { country: values.countryCode });
    trackClientEvent(analyticsEvents.generationStarted, { country: values.countryCode });
    try {
      const response = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error("generation_failed");
      const data = (await response.json()) as {
        slug?: string;
        accessToken?: string;
        deleteToken?: string;
        providerStatus?: ProviderStatus;
      };
      if (!data.slug || !data.accessToken) throw new Error("missing_slug");
      storeStorySecrets(data.slug, data.accessToken, data.deleteToken);
      setProviderStatus(data.providerStatus ?? null);
      trackClientEvent(analyticsEvents.generationCompleted, { country: values.countryCode });
      setStep(3);
      window.setTimeout(() => {
        router.push(`/story/${data.slug}?access=${encodeURIComponent(data.accessToken!)}`);
      }, 1200);
    } catch {
      setError("Не удалось собрать выпуск. Проверьте соединение и попробуйте ещё раз.");
      setStep(1);
    }
  }

  return (
    <main className="paper-texture min-h-screen px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-2xl">
        <header className="newspaper-rule flex items-center justify-between">
          <Link href="/" className="font-serif text-2xl font-bold">
            Retro Pressa
          </Link>
          <span className="text-xs uppercase tracking-widest text-[var(--muted)]">
            Первый выпуск жизни
          </span>
        </header>

        {step === 1 ? (
          <section className="mt-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              Бесплатная персональная история
            </p>
            <h1 className="font-serif mt-3 text-4xl leading-tight">
              Соберите первый выпуск его жизни
            </h1>
            <p className="mt-3 text-[var(--muted)]">
              Введите имя, дату и место рождения. Сначала покажем мир того дня — без вопросов про бюджет и
              срочность.
            </p>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <Input
                label="Имя человека"
                placeholder="Например, Александр"
                error={form.formState.errors.recipientName?.message}
                {...form.register("recipientName")}
              />
              <Input
                label="Дата рождения"
                type="date"
                error={form.formState.errors.birthDate?.message}
                {...form.register("birthDate")}
              />
              <div className="sm:col-span-2">
                <p className="mb-2 text-sm font-semibold">Страна</p>
                <div className="flex flex-wrap gap-2">
                  {quickCountryCodes.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        const country = countries.find(([id]) => id === code);
                        form.setValue("countryCode", code);
                        form.setValue("countryName", country?.[1] ?? "");
                      }}
                      className={`min-h-11 border px-3 text-sm ${
                        countryCode === code
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--paper)]"
                          : "border-[var(--border)]"
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
              <Select
                label="Или выберите страну"
                value={countryCode}
                {...form.register("countryCode")}
                onChange={(event) => {
                  const country = countries.find(([code]) => code === event.target.value);
                  form.setValue("countryCode", event.target.value);
                  form.setValue("countryName", country?.[1] ?? "");
                }}
              >
                <option value="">Выберите страну</option>
                {countries.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </Select>
              <Input
                label="Город рождения"
                placeholder="Москва"
                error={form.formState.errors.city?.message}
                {...form.register("city")}
              />
              <label className="grid gap-1.5 text-sm font-semibold sm:col-span-2">
                Фотография для обложки (необязательно)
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
                  <span className="font-normal text-[var(--muted)]">
                    Фото временно недоступно — выпуск всё равно будет готов.
                  </span>
                ) : null}
              </label>
            </div>
            {error ? <p className="mt-5 text-sm text-[var(--accent)]">{error}</p> : null}
            <Button
              className="mt-8 w-full sm:w-auto"
              onClick={() =>
                void form.trigger(["recipientName", "birthDate", "countryCode", "countryName", "city"]).then((valid) => {
                  if (valid) void startGeneration();
                })
              }
            >
              Собрать первый выпуск его жизни
            </Button>
            <p className="mt-3 text-sm text-[var(--muted)]">
              Создание занимает около минуты. Базовый результат — бесплатно.
            </p>
          </section>
        ) : null}

        {step === 2 ? (
          <section className="mx-auto mt-20 max-w-md text-center">
            <div className="mx-auto size-12 animate-spin rounded-full border-2 border-[var(--paper-dark)] border-t-[var(--accent)]" />
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)] mt-8">Редакция собирает выпуск</p>
            <p className="font-serif mt-4 text-3xl">{generationMessages[message]}</p>
            <p className="mt-4 text-sm text-[var(--muted)]">
              Поиск начинается сразу. Как только материалы готовы, откроем первую полосу.
            </p>
          </section>
        ) : null}

        {step === 3 ? (
          <section className="mx-auto mt-20 max-w-lg">
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Материалы собраны</p>
            <h2 className="font-serif mt-3 text-3xl">Открываем первую полосу</h2>
            <ul className="mt-6 space-y-2 text-sm">
              {confirmations
                .filter((item) => providerStatus?.[item.key] === "ok")
                .filter((item, index, list) => list.findIndex((entry) => entry.ok === item.ok) === index)
                .map((item) => (
                  <li key={item.key} className="border border-[var(--success)] px-3 py-2 text-[var(--success)]">
                    {item.ok}
                  </li>
                ))}
            </ul>
            <p className="mt-5 text-sm text-[var(--muted)]">Переходим к газетной первой полосе…</p>
          </section>
        ) : null}
      </div>
    </main>
  );
}
