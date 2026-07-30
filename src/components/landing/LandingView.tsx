"use client";

import Link from "next/link";
import { useEffect } from "react";
import { analyticsEvents, trackClientEvent } from "@/lib/analytics/events";

export function LandingView() {
  useEffect(() => {
    trackClientEvent(analyticsEvents.landingView);
  }, []);

  return (
    <main className="paper-texture relative flex min-h-screen overflow-hidden px-5 py-5 sm:px-10 sm:py-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(122,30,37,0.12),transparent_40%),linear-gradient(180deg,var(--paper)_0%,var(--paper-dark)_100%)]" />
      <div className="absolute inset-0 opacity-25 [background-image:linear-gradient(90deg,transparent_49.8%,var(--border)_50%,transparent_50.2%)] [background-size:18px_18px]" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col">
        <header className="newspaper-rule flex items-center justify-between text-xs uppercase tracking-[0.18em]">
          <span>Personal edition</span>
          <span>Семейный архив</span>
          <span>№ 01</span>
        </header>
        <section className="flex flex-1 flex-col justify-center py-14 sm:py-20">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            Бесплатная персональная история
          </p>
          <p className="font-serif text-4xl font-bold leading-none tracking-tight sm:text-6xl lg:text-7xl">
            Retro Pressa
          </p>
          <div className="my-6 h-px w-full bg-[var(--ink)]" />
          <div>
            <h1 className="font-serif max-w-4xl text-4xl leading-[1.05] sm:text-6xl">
              Каким был мир в день его рождения?
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--muted)]">
              Введите дату и место. Мы соберём события, фильмы, людей и детали эпохи в персональный выпуск о
              вашем близком.
            </p>
            <Link
              href="/create"
              className="mt-8 inline-flex min-h-12 items-center bg-[var(--accent)] px-6 font-semibold text-[var(--paper)] transition-colors hover:bg-[#5e141a]"
            >
              Собрать первый выпуск
            </Link>
            <p className="mt-3 text-sm text-[var(--muted)]">
              Результат можно открыть по ссылке, отправить близким или сохранить.
            </p>
          </div>
        </section>
        <footer className="newspaper-rule flex justify-between text-xs text-[var(--muted)]">
          <span>Мир в день вашего рождения</span>
          <Link href="/examples" className="underline underline-offset-4">
            Примеры подарков
          </Link>
        </footer>
      </div>
    </main>
  );
}
