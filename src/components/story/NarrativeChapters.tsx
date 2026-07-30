"use client";

import type { NarrativeChapter, SourceFact } from "@/types/source-fact";

const exactnessLabels: Record<string, string> = {
  exact_day: "Точно в этот день",
  same_month: "В этом месяце",
  same_year: "В этом году",
  era: "Атмосфера эпохи",
};

const chapterMarks: Record<string, string> = {
  exactDay: "01",
  localWorld: "02",
  culture: "03",
  prices: "04",
  sameBirthdayPeople: "05",
  personalBridge: "06",
  giftContinuation: "07",
};

function FactCard({ fact }: { fact: SourceFact }) {
  return (
    <article className="research-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="badge-exact">{exactnessLabels[fact.exactness] ?? fact.exactness}</span>
        <span className="text-xs uppercase tracking-widest text-[var(--muted)]">{fact.sourceName}</span>
      </div>
      <h3 className="font-serif mt-3 text-2xl leading-snug">{fact.title}</h3>
      <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{fact.summary}</p>
      {fact.sourceUrl ? (
        <a
          className="mt-4 inline-block text-sm underline underline-offset-4"
          href={fact.sourceUrl}
          target="_blank"
          rel="noreferrer"
        >
          Источник: {fact.sourceName}
        </a>
      ) : null}
    </article>
  );
}

export function NarrativeChapters({
  chapters,
  unlocked,
}: {
  chapters: NarrativeChapter[];
  unlocked: boolean;
}) {
  const visible = chapters.filter((chapter) => {
    // Cover, personal bridge and gift continuation are rendered by dedicated UI blocks.
    if (chapter.id === "cover" || chapter.id === "personalBridge" || chapter.id === "giftContinuation") {
      return false;
    }
    if (!unlocked && chapter.coverage === "empty") return false;
    return true;
  });

  return (
    <>
      {visible.map((chapter) => {
        if (chapter.coverage === "empty" && chapter.id !== "personalBridge") {
          return (
            <section key={chapter.id} className="story-reveal section-rule py-6">
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
                Уровень точности
              </p>
              <h2 className="font-serif mt-2 text-2xl">{chapter.title}</h2>
              <p className="mt-3 max-w-2xl border-l-2 border-[var(--border)] pl-4 text-sm text-[var(--muted)]">
                {chapter.missingReason}
              </p>
            </section>
          );
        }

        return (
          <section key={chapter.id} className="story-reveal section-rule py-8">
            <div className="flex items-start gap-4">
              <span className="chapter-mark">{chapterMarks[chapter.id] ?? "•"}</span>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">
                  Исторические материалы
                </p>
                <h2 className="font-serif mt-1 text-3xl sm:text-4xl">{chapter.title}</h2>
                <p className="mt-3 max-w-2xl text-[var(--muted)]">{chapter.subtitle}</p>
                {chapter.availableExactnessLevels.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {chapter.availableExactnessLevels.map((level) => (
                      <span key={level} className="badge-exact">
                        {exactnessLabels[level]}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
            {chapter.cards.length ? (
              <div className={`mt-6 grid gap-4 ${chapter.cards.length > 1 ? "sm:grid-cols-2" : ""}`}>
                {chapter.cards.map((fact) => (
                  <FactCard key={fact.id} fact={fact} />
                ))}
              </div>
            ) : chapter.missingReason ? (
              <p className="mt-5 border-l-2 border-[var(--border)] pl-4 text-[var(--muted)]">
                {chapter.missingReason}
              </p>
            ) : null}
          </section>
        );
      })}
    </>
  );
}
