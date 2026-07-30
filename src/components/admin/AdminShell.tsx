"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const navigation = [
  ["/admin/dashboard", "Сводка"],
  ["/admin/leads", "Лиды"],
  ["/admin/stories", "Выпуски"],
  ["/admin/curated-data", "Данные"],
  ["/admin/prices", "Цены"],
  ["/admin/webhook-jobs", "Вебхуки"],
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  if (pathname === "/admin/login") return <>{children}</>;

  async function logout() {
    setIsLoggingOut(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="paper-texture min-h-screen">
      <header className="border-b border-[var(--ink)] bg-[var(--paper)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link href="/admin/dashboard" className="font-serif text-xl font-bold">Retro Pressa <span className="text-sm font-normal">/ редакция</span></Link>
          <nav className="order-3 flex w-full gap-1 overflow-x-auto text-sm sm:order-2 sm:w-auto sm:flex-1">
            {navigation.map(([href, label]) => (
              <Link key={href} href={href} className={`whitespace-nowrap border-b-2 px-2 py-1.5 transition-colors ${pathname.startsWith(href) ? "border-[var(--accent)] text-[var(--accent)]" : "border-transparent hover:border-[var(--border)]"}`}>{label}</Link>
            ))}
          </nav>
          <button type="button" onClick={logout} disabled={isLoggingOut} className="text-sm underline underline-offset-4 disabled:opacity-50">{isLoggingOut ? "Выход…" : "Выйти"}</button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
