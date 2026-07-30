"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Recipient = { id: string; name: string; city?: string; countryName?: string };
type Lead = { id: string; createdAt?: string; contactName?: string; email?: string; phone?: string; messenger?: string; score?: number; temperature?: string; status?: string; managerComment?: string; deliveryCountry?: string; deliveryCity?: string; source?: string; medium?: string; campaign?: string; content?: string; term?: string; recipients?: Recipient[]; stories?: Story[] };
type Fact = { id: string; title: string; isHidden: boolean };
type Story = {
  id: string;
  slug: string;
  accessToken?: string;
  createdAt?: string;
  status?: string;
  recipient?: { name?: string };
  lead?: { score?: number; temperature?: string };
  facts?: Fact[];
  _count?: { facts?: number };
};

function storyOwnerHref(story: { slug: string; accessToken?: string }) {
  return story.accessToken
    ? `/story/${story.slug}?access=${encodeURIComponent(story.accessToken)}`
    : `/story/${story.slug}`;
}
type Entry = { id: string; title: string; category?: string; yearFrom?: number; yearTo?: number; value?: number; currency?: string; sourceName?: string; isApproved: boolean };
type Job = { id: string; createdAt?: string; eventType?: string; status?: string; attempts?: number; lastError?: string };

const date = (value?: string) => value ? new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "—";
const contact = (lead: Lead) => lead.email ?? lead.phone ?? lead.messenger ?? "—";

function Notice({ error }: { error: string }) {
  return error ? <p className="border border-[var(--accent)] bg-[#f7e1df] p-3 text-sm text-[var(--accent)]">{error}</p> : null;
}

function PageTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b-2 border-[var(--ink)] pb-3"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Администрирование</p><h1 className="font-serif text-3xl font-bold">{title}</h1></div>{children}</div>;
}

type Funnel = {
  storiesCreated: number;
  coversRevealed: number;
  storiesActivated: number;
  leadsSubmitted: number;
  giftRequestsSubmitted: number;
  activationRate: number;
  leadConversion: number;
  giftRequestConversion: number;
};

function pct(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

export function DashboardView() {
  const [funnel, setFunnel] = useState<Funnel | null>(null);
  const [error, setError] = useState("");
  const [from, setFrom] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 30);
    return date.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    const query = new URLSearchParams({
      from: new Date(`${from}T00:00:00.000Z`).toISOString(),
      to: new Date(`${to}T23:59:59.999Z`).toISOString(),
    });
    fetch(`/api/admin/funnel?${query}`)
      .then(async (response) => {
        if (!response.ok) throw new Error("funnel_failed");
        return response.json();
      })
      .then((data: Funnel) => setFunnel(data))
      .catch(() => setError("Не удалось загрузить воронку."));
  }, [from, to]);

  const cards = funnel
    ? [
        ["Создано выпусков", funnel.storiesCreated],
        ["Открыто первых полос", funnel.coversRevealed],
        ["Activated stories", funnel.storiesActivated],
        ["Сохранено контактов", funnel.leadsSubmitted],
        ["Запросов подарка", funnel.giftRequestsSubmitted],
        ["Activation rate", pct(funnel.activationRate)],
        ["Lead conversion", pct(funnel.leadConversion)],
        ["Gift request conversion", pct(funnel.giftRequestConversion)],
      ]
    : [];

  return (
    <>
      <PageTitle title="Сводка редакции">
        <div className="flex flex-wrap gap-2 text-sm">
          <label>
            С{" "}
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className="border border-[var(--border)] bg-[var(--paper)] px-2 py-1"
            />
          </label>
          <label>
            По{" "}
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className="border border-[var(--border)] bg-[var(--paper)] px-2 py-1"
            />
          </label>
        </div>
      </PageTitle>
      <Notice error={error} />
      <p className="mb-4 text-sm text-[var(--muted)]">
        Агрегаты по всей выборке за период. Контакты и персональные данные не отображаются.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <article key={String(label)} className="border border-[var(--ink)] bg-[var(--paper)] p-5">
            <p className="text-sm text-[var(--muted)]">{label}</p>
            <p className="font-serif text-4xl">{value}</p>
          </article>
        ))}
      </div>
      <div className="mt-6 flex gap-4 text-sm">
        <Link href="/admin/leads" className="underline">
          Открыть лиды →
        </Link>
        <Link href="/admin/stories" className="underline">
          Открыть выпуски →
        </Link>
      </div>
    </>
  );
}

export function LeadsView() {
  const [leads, setLeads] = useState<Lead[]>([]); const [error, setError] = useState(""); const [params, setParams] = useState({ q: "", status: "", temperature: "" });
  useEffect(() => {
    const query = new URLSearchParams({ take: "100", ...(params.status && { status: params.status }), ...(params.temperature && { temperature: params.temperature }) });
    fetch(`/api/admin/leads?${query}`)
      .then((response) => response.json())
      .then((data) => {
        const list = data.leads ?? [];
        setLeads(list.filter((lead: Lead) => !params.q || `${lead.contactName} ${contact(lead)}`.toLowerCase().includes(params.q.toLowerCase())));
      })
      .catch(() => setError("Не удалось загрузить лиды."));
  }, [params]);
  return <><PageTitle title="Лиды"><Link href="/api/admin/leads/export" className="border border-[var(--ink)] px-3 py-2 text-sm hover:bg-[var(--ink)] hover:text-[var(--paper)]">Скачать CSV</Link></PageTitle><div className="mb-4 grid gap-2 sm:grid-cols-3"><input value={params.q} onChange={(e) => setParams({ ...params, q: e.target.value })} placeholder="Поиск по имени или контакту" className="border border-[var(--border)] bg-[var(--paper)] px-3 py-2" /><select value={params.status} onChange={(e) => setParams({ ...params, status: e.target.value })} className="border border-[var(--border)] bg-[var(--paper)] px-3 py-2"><option value="">Все статусы</option><option value="new">Новый</option><option value="contacted">В работе</option><option value="won">Успешный</option><option value="lost">Закрыт</option></select><select value={params.temperature} onChange={(e) => setParams({ ...params, temperature: e.target.value })} className="border border-[var(--border)] bg-[var(--paper)] px-3 py-2"><option value="">Любая температура</option><option value="cold">Холодный</option><option value="interested">Интерес</option><option value="warm">Тёплый</option><option value="hot">Горячий</option></select></div><Notice error={error} /><div className="overflow-x-auto border border-[var(--border)]"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[var(--paper-dark)] text-xs uppercase"><tr>{["Дата", "Контакт", "Получатель", "Балл", "Температура", "Статус"].map((x) => <th key={x} className="px-3 py-2">{x}</th>)}</tr></thead><tbody>{leads.map((lead) => <tr key={lead.id} className="border-t border-[var(--border)] hover:bg-white/30"><td className="px-3 py-2">{date(lead.createdAt)}</td><td className="px-3 py-2"><Link href={`/admin/leads/${lead.id}`} className="font-semibold underline">{lead.contactName ?? "Без имени"}</Link><br /><span className="text-[var(--muted)]">{contact(lead)}</span></td><td className="px-3 py-2">{lead.recipients?.map((r) => r.name).join(", ") || "—"}</td><td className="px-3 py-2">{lead.score}</td><td className="px-3 py-2">{lead.temperature}</td><td className="px-3 py-2">{lead.status}</td></tr>)}{!leads.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-[var(--muted)]">Лидов нет.</td></tr>}</tbody></table></div></>;
}

export function LeadDetailView({ id }: { id: string }) {
  const [lead, setLead] = useState<Lead | null>(null); const [comment, setComment] = useState(""); const [status, setStatus] = useState("new"); const [error, setError] = useState(""); const [saved, setSaved] = useState(false);
  useEffect(() => { fetch(`/api/admin/leads/${id}`).then(async (r) => { const data = await r.json(); if (!r.ok) throw new Error(data.error); setLead(data); setComment(data.managerComment ?? ""); setStatus(data.status); }).catch((e) => setError(e.message ?? "Не удалось загрузить лид.")); }, [id]);
  async function save() { setSaved(false); const response = await fetch(`/api/admin/leads/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, managerComment: comment }) }); if (!response.ok) return setError((await response.json()).error ?? "Не удалось сохранить."); setSaved(true); }
  if (!lead) return <><PageTitle title="Карточка лида" /><Notice error={error} /><p className="text-[var(--muted)]">Загрузка…</p></>;
  const utm = [["Источник", lead.source], ["Канал", lead.medium], ["Кампания", lead.campaign], ["Контент", lead.content], ["Термин", lead.term]];
  return <><PageTitle title={lead.contactName ?? "Лид без имени"}><Link href="/admin/leads" className="text-sm underline">← К лидам</Link></PageTitle><Notice error={error} /><div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]"><section className="space-y-5"><div className="border border-[var(--border)] p-4"><h2 className="font-serif text-xl">Контакт и заявка</h2><dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><div><dt className="text-[var(--muted)]">Контакт</dt><dd>{contact(lead)}</dd></div><div><dt className="text-[var(--muted)]">Создан</dt><dd>{date(lead.createdAt)}</dd></div><div><dt className="text-[var(--muted)]">Балл / температура</dt><dd>{lead.score} / {lead.temperature}</dd></div><div><dt className="text-[var(--muted)]">Доставка</dt><dd>{[lead.deliveryCountry, lead.deliveryCity].filter(Boolean).join(", ") || "—"}</dd></div></dl></div><div className="border border-[var(--border)] p-4"><h2 className="font-serif text-xl">UTM и источник</h2><dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">{utm.map(([name, value]) => <div key={name}><dt className="text-[var(--muted)]">{name}</dt><dd className="break-words">{value || "—"}</dd></div>)}</dl></div><div className="border border-[var(--border)] p-4"><h2 className="font-serif text-xl">Получатели и выпуски</h2>{lead.recipients?.map((recipient) => <p key={recipient.id} className="mt-2">{recipient.name} · {recipient.city}, {recipient.countryName}</p>)}{lead.stories?.map((story) => <Link key={story.id} href={storyOwnerHref(story)} target="_blank" className="mt-2 block text-sm underline">Открыть выпуск {story.slug} ↗</Link>)}</div></section><aside className="border border-[var(--ink)] p-4"><h2 className="font-serif text-xl">Работа с лидом</h2><label className="mt-4 block text-sm">Статус<select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full border border-[var(--border)] bg-[var(--paper)] p-2"><option value="new">Новый</option><option value="contacted">В работе</option><option value="won">Успешный</option><option value="lost">Закрыт</option></select></label><label className="mt-4 block text-sm">Комментарий менеджера<textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={7} className="mt-1 w-full border border-[var(--border)] bg-[var(--paper)] p-2" /></label><button onClick={save} className="mt-4 bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--paper)]">Сохранить</button>{saved && <p className="mt-2 text-sm text-[var(--success)]">Сохранено.</p>}</aside></div></>;
}

export function StoriesView() {
  const [stories, setStories] = useState<Story[]>([]); const [error, setError] = useState("");
  const load = () => fetch("/api/admin/stories?take=100").then((r) => r.json()).then((data) => setStories(data.stories ?? [])).catch(() => setError("Не удалось загрузить выпуски."));
  useEffect(() => { void load(); }, []);
  async function update(id: string, body: object) { const response = await fetch(`/api/admin/stories/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); if (!response.ok) setError((await response.json()).error ?? "Действие не выполнено."); else load(); }
  return <><PageTitle title="Выпуски" /><Notice error={error} /><div className="space-y-3">{stories.map((story) => <article key={story.id} className="border border-[var(--border)] p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-serif text-xl">{story.recipient?.name ?? "Без получателя"}</h2><p className="text-sm text-[var(--muted)]">{date(story.createdAt)} · {story.status} · фактов: {story._count?.facts ?? 0}</p><p className="mt-1 text-sm">Лид: {story.lead?.score ?? "—"} баллов, {story.lead?.temperature ?? "—"}</p></div><div className="flex flex-wrap gap-2"><Link href={storyOwnerHref(story)} target="_blank" className="border border-[var(--border)] px-3 py-1.5 text-sm">Открыть ↗</Link><button onClick={() => update(story.id, { regenerateText: true })} className="border border-[var(--ink)] px-3 py-1.5 text-sm">Перегенерировать</button></div></div>{story.facts?.length ? <div className="mt-3 flex flex-wrap gap-2">{story.facts.map((fact) => <button key={fact.id} onClick={() => update(story.id, { factId: fact.id, isHidden: !fact.isHidden })} className={`border px-2 py-1 text-xs ${fact.isHidden ? "border-[var(--border)] text-[var(--muted)]" : "border-[var(--accent)] text-[var(--accent)]"}`}>{fact.isHidden ? `Показать: ${fact.title}` : `Скрыть: ${fact.title}`}</button>)}</div> : null}</article>)}{!stories.length && <p className="text-[var(--muted)]">Выпусков пока нет.</p>}</div></>;
}

function EntriesView({ prices = false }: { prices?: boolean }) {
  const endpoint = prices ? "/api/admin/prices" : "/api/admin/curated-data"; const [entries, setEntries] = useState<Entry[]>([]); const [error, setError] = useState(""); const [form, setForm] = useState<Record<string, string>>({});
  const load = () => fetch(endpoint).then((r) => r.json()).then((data) => setEntries(data.entries ?? [])).catch(() => setError("Не удалось загрузить записи."));
  useEffect(() => {
    void fetch(endpoint).then((r) => r.json()).then((data) => setEntries(data.entries ?? [])).catch(() => setError("Не удалось загрузить записи."));
  }, [endpoint]);
  async function add(event: React.FormEvent) { event.preventDefault(); const body = prices ? { title: form.title, price: Number(form.price), currency: form.currency, unit: form.unit, countryCode: form.countryCode, year: Number(form.year), sourceName: form.sourceName, sourceUrl: form.sourceUrl || undefined, isApproved: false } : { category: form.category, title: form.title, summary: form.summary, eventDate: form.eventDate || undefined, countryCode: form.countryCode || undefined, sourceName: form.sourceName, sourceUrl: form.sourceUrl || undefined, exactness: form.exactness || "same_year", isApproved: false }; const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); if (!response.ok) setError((await response.json()).error ?? "Не удалось добавить запись."); else { setForm({}); load(); } }
  async function toggle(entry: Entry) { const response = await fetch(`/api/admin/curated-data/${entry.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isApproved: !entry.isApproved }) }); if (!response.ok) setError("Не удалось изменить статус."); else load(); }
  const fields = prices ? [["title", "Название"], ["price", "Цена"], ["currency", "Валюта"], ["unit", "Единица"], ["countryCode", "Код страны"], ["year", "Год"], ["sourceName", "Источник"], ["sourceUrl", "Ссылка"]] : [["category", "Категория"], ["title", "Заголовок"], ["summary", "Описание"], ["eventDate", "Дата (ГГГГ-ММ-ДД)"], ["countryCode", "Код страны"], ["sourceName", "Источник"], ["sourceUrl", "Ссылка"]];
  return <><PageTitle title={prices ? "Исторические цены" : "Редакционные данные"} /><Notice error={error} /><div className="grid gap-6 lg:grid-cols-[0.75fr_1.25fr]"><form onSubmit={add} className="border border-[var(--ink)] p-4"><h2 className="font-serif text-xl">Добавить запись</h2><div className="mt-3 grid gap-2">{fields.map(([key, label]) => <label key={key} className="text-sm">{label}<input required={["title", "sourceName", "price", "currency", "unit", "year"].includes(key)} value={form[key] ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value })} type={key === "eventDate" ? "date" : ["price", "year"].includes(key) ? "number" : "text"} className="mt-1 w-full border border-[var(--border)] bg-[var(--paper)] p-2" /></label>)}</div><button className="mt-4 bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--paper)]">Добавить</button></form><div className="space-y-2">{entries.map((entry) => <article key={entry.id} className="border border-[var(--border)] p-3"><div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{entry.title}</h2><p className="text-sm text-[var(--muted)]">{prices ? `${entry.value ?? "—"} ${entry.currency ?? ""} · ${entry.yearFrom}` : `${entry.category} · ${entry.yearFrom}–${entry.yearTo}`} · {entry.sourceName}</p></div><button onClick={() => toggle(entry)} className={`border px-2 py-1 text-xs ${entry.isApproved ? "border-[var(--success)] text-[var(--success)]" : "border-[var(--accent)] text-[var(--accent)]"}`}>{entry.isApproved ? "Одобрено" : "На проверке"}</button></div></article>)}{!entries.length && <p className="text-[var(--muted)]">Записей пока нет.</p>}</div></div></>;
}
export const CuratedDataView = () => <EntriesView />;
export const PricesView = () => <EntriesView prices />;

export function WebhookJobsView() {
  const [jobs, setJobs] = useState<Job[]>([]); const [error, setError] = useState("");
  const load = () => fetch("/api/admin/webhook-jobs").then((r) => r.json()).then((data) => setJobs(data.jobs ?? [])).catch(() => setError("Не удалось загрузить задачи."));
  useEffect(() => { void load(); }, []);
  async function retry(id: string) { const response = await fetch(`/api/admin/webhook-jobs/${id}/retry`, { method: "POST" }); if (!response.ok) setError((await response.json()).error ?? "Не удалось повторить отправку."); else load(); }
  return <><PageTitle title="Очередь вебхуков" /><Notice error={error} /><div className="overflow-x-auto border border-[var(--border)]"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-[var(--paper-dark)] text-xs uppercase"><tr>{["Создано", "Тип", "Статус", "Попытки", "Ошибка", ""].map((x) => <th key={x} className="px-3 py-2">{x}</th>)}</tr></thead><tbody>{jobs.map((job) => <tr key={job.id} className="border-t border-[var(--border)]"><td className="px-3 py-2">{date(job.createdAt)}</td><td className="px-3 py-2">{job.eventType}</td><td className="px-3 py-2">{job.status}</td><td className="px-3 py-2">{job.attempts}</td><td className="max-w-xs px-3 py-2 text-[var(--accent)]">{job.lastError ?? "—"}</td><td className="px-3 py-2">{["pending", "failed"].includes(job.status ?? "") && <button onClick={() => retry(job.id)} className="border border-[var(--ink)] px-2 py-1 text-xs">Повторить</button>}</td></tr>)}{!jobs.length && <tr><td colSpan={6} className="px-3 py-8 text-center text-[var(--muted)]">Задач нет.</td></tr>}</tbody></table></div></>;
}
