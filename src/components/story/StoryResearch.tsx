"use client";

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

const exactnessLabels: Record<string, string> = {
  exact_day: "В этот день",
  same_month: "В этом месяце",
  same_year: "В этом году",
  era: "Эпоха",
};

const categoryMeta: Record<string, { label: string; mark: string }> = {
  history: { label: "События", mark: "01" },
  person: { label: "Люди", mark: "02" },
  movie: { label: "Кино", mark: "03" },
  music: { label: "Музыка", mark: "04" },
  sport: { label: "Спорт", mark: "05" },
  price: { label: "Цены", mark: "06" },
  weather: { label: "Погода", mark: "07" },
};

function decadeOf(year: number): string {
  return `${Math.floor(year / 10) * 10}-е`;
}

function yearFromFact(fact: Fact): number | null {
  if (fact.eventDate) {
    const year = Number(fact.eventDate.slice(0, 4));
    return Number.isFinite(year) ? year : null;
  }
  const match = fact.title.match(/\b(1[89]\d{2}|20\d{2})\b/);
  return match ? Number(match[1]) : null;
}

export function ResearchPulse({
  name,
  birthDate,
  city,
  countryName,
  facts,
}: {
  name: string;
  birthDate?: string;
  city?: string;
  countryName?: string;
  facts: Fact[];
}) {
  const birth = birthDate ? new Date(birthDate) : null;
  const year = birth && !Number.isNaN(birth.getTime()) ? birth.getUTCFullYear() : null;
  const age =
    birth && !Number.isNaN(birth.getTime())
      ? Math.max(0, new Date().getFullYear() - birth.getUTCFullYear())
      : null;
  const counts = {
    history: facts.filter((f) => f.category === "history").length,
    person: facts.filter((f) => f.category === "person").length,
    movie: facts.filter((f) => f.category === "movie").length,
    music: facts.filter((f) => f.category === "music").length,
  };
  const found = Object.values(counts).reduce((sum, value) => sum + value, 0);

  return (
    <section className="story-reveal border-y-2 border-[var(--ink)] py-6">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Досье исследования</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <div className="infographic-cell">
          <p className="infographic-label">Год рождения</p>
          <p className="infographic-value">{year ?? "—"}</p>
          <p className="infographic-note">{year ? decadeOf(year) : "дата уточняется"}</p>
        </div>
        <div className="infographic-cell">
          <p className="infographic-label">Сколько лет истории</p>
          <p className="infographic-value">{age ?? "—"}</p>
          <p className="infographic-note">от этого дня до сейчас</p>
        </div>
        <div className="infographic-cell">
          <p className="infographic-label">Место</p>
          <p className="infographic-value text-[clamp(1.4rem,4vw,2rem)] leading-tight">
            {city ?? "Город"}
          </p>
          <p className="infographic-note">{countryName ?? "страна"}</p>
        </div>
        <div className="infographic-cell accent">
          <p className="infographic-label">Найдено материалов</p>
          <p className="infographic-value">{found}</p>
          <p className="infographic-note">
            {counts.history} событий · {counts.person} людей · {counts.movie} кино
          </p>
        </div>
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
        Мы собрали подтверждённые факты вокруг дня рождения {name}: что происходило в календаре,
        кто появился на свет в ту же дату, какое кино и музыка звучали рядом с этой эпохой.
      </p>
    </section>
  );
}

export function EventTimeline({ facts }: { facts: Fact[] }) {
  const events = facts
    .filter((fact) => fact.category === "history")
    .map((fact) => ({ fact, year: yearFromFact(fact) }))
    .filter((item) => item.year)
    .slice(0, 6);
  if (!events.length) return null;

  return (
    <section className="story-reveal section-rule py-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Инфографика дня</p>
          <h2 className="font-serif mt-2 text-3xl sm:text-4xl">Лента событий этой даты</h2>
        </div>
        <p className="hidden text-right text-xs uppercase tracking-widest text-[var(--muted)] sm:block">
          Годы рядом
          <br />с вашей датой
        </p>
      </div>
      <ol className="timeline mt-8">
        {events.map(({ fact, year }, index) => (
          <li key={fact.id ?? `${year}-${index}`} className="timeline-item">
            <div className="timeline-year">{year}</div>
            <div className="timeline-card">
              <span className="badge-exact">{exactnessLabels[fact.exactness ?? "era"]}</span>
              <h3 className="font-serif mt-2 text-xl leading-snug">{fact.title.replace(/^\d{4}:\s*/, "")}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{fact.summary}</p>
              {fact.sourceUrl ? (
                <a
                  className="mt-3 inline-block text-sm underline underline-offset-4"
                  href={fact.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Источник: {fact.sourceName ?? "открыть"}
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function FactGallery({
  facts,
  category,
  title,
  lead,
  note,
}: {
  facts: Fact[];
  category: string;
  title: string;
  lead?: string;
  note?: string;
}) {
  const items = facts.filter((fact) => fact.category === category);
  if (!items.length && !note) return null;
  const meta = categoryMeta[category] ?? { label: title, mark: "•" };

  return (
    <section className="story-reveal section-rule py-8">
      <div className="flex items-start gap-4">
        <span className="chapter-mark">{meta.mark}</span>
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">{meta.label}</p>
          <h2 className="font-serif mt-1 text-3xl sm:text-4xl">{title}</h2>
          {lead ? <p className="mt-3 max-w-2xl text-[var(--muted)]">{lead}</p> : null}
          {note ? <p className="mt-2 text-sm text-[var(--muted)]">{note}</p> : null}
        </div>
      </div>
      {items.length ? (
        <div className={`mt-6 grid gap-4 ${items.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {items.map((fact, index) => (
            <article key={fact.id ?? index} className="research-card">
              <div className="flex items-center justify-between gap-3">
                <span className="badge-exact">{exactnessLabels[fact.exactness ?? "era"]}</span>
                <span className="text-xs uppercase tracking-widest text-[var(--muted)]">
                  {fact.sourceName ?? "Источник"}
                </span>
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
                  Читать источник
                </a>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-5 border-l-2 border-[var(--border)] pl-4 text-[var(--muted)]">
          Для этого блока пока мало подтверждённых материалов — лучше меньше фактов, чем выдумка.
        </p>
      )}
    </section>
  );
}

export function HookQuote({ text }: { text: string }) {
  if (!text) return null;
  return (
    <section className="story-reveal my-8 border-y border-[var(--ink)] py-8">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Коротко о настроении</p>
      <blockquote className="font-serif mt-4 max-w-3xl text-2xl leading-snug sm:text-3xl">
        “{text}”
      </blockquote>
    </section>
  );
}

export function EraSnapshot({ year, city }: { year?: number | null; city?: string }) {
  if (!year) return null;
  const decade = decadeOf(year);
  return (
    <section className="story-reveal section-rule py-8">
      <p className="text-xs uppercase tracking-[0.2em] text-[var(--accent)]">Контекст эпохи</p>
      <h2 className="font-serif mt-2 text-3xl">Каким был мир в {decade}</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="infographic-cell">
          <p className="infographic-label">Десятилетие</p>
          <p className="infographic-value text-[2rem]">{decade}</p>
          <p className="infographic-note">рамка для музыки, моды и новостей</p>
        </div>
        <div className="infographic-cell">
          <p className="infographic-label">Точка на карте</p>
          <p className="infographic-value text-[1.6rem] leading-tight">{city ?? "город рождения"}</p>
          <p className="infographic-note">личное начало большой истории</p>
        </div>
        <div className="infographic-cell">
          <p className="infographic-label">Принцип выпуска</p>
          <p className="infographic-value text-[1.35rem] leading-tight">Только источники</p>
          <p className="infographic-note">без выдуманных дат и «фейковых» хитов</p>
        </div>
      </div>
    </section>
  );
}
