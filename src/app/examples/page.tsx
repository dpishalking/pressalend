import Link from "next/link";

const examples = [
  ["Газета к юбилею", "История одного дня, свёрстанная как специальный выпуск для семейного вечера."],
  ["Цифровой выпуск", "Личная ссылка, которой можно поделиться в день рождения — даже на расстоянии."],
  ["Подарочный набор", "Выпуск, который можно вручить вместе с письмом и памятными фотографиями."],
];

export const metadata = { title: "Примеры подарков", description: "Как Retro Pressa превращает дату рождения в личный подарок." };

export default function ExamplesPage() {
  return <main className="paper-texture min-h-screen px-5 py-6 sm:px-10"><div className="mx-auto max-w-5xl"><header className="newspaper-rule flex justify-between"><Link className="font-serif text-2xl font-bold" href="/">Retro Pressa</Link><Link className="text-sm underline underline-offset-4" href="/create">Собрать выпуск</Link></header><section className="py-12"><p className="text-xs uppercase tracking-widest text-[var(--accent)]">Подарочные форматы</p><h1 className="font-serif mt-3 text-5xl">История, которую приятно вручить</h1><div className="mt-10 grid gap-5 md:grid-cols-3">{examples.map(([title, text], index) => <article className="border border-[var(--border)] p-5" key={title}><div className="flex aspect-[4/5] items-end bg-[var(--paper-dark)] p-4"><span className="font-serif text-2xl">Retro<br />Pressa<br /><small className="text-xs">№ 0{index + 1}</small></span></div><h2 className="font-serif mt-5 text-2xl">{title}</h2><p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{text}</p></article>)}</div><Link href="/create" className="mt-10 inline-flex min-h-12 items-center bg-[var(--accent)] px-6 font-semibold text-[var(--paper)]">Собрать этот день</Link></section></div></main>;
}
