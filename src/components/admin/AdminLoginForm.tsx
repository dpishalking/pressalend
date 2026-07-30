"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export function AdminLoginForm({ needsSetup }: { needsSetup: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const data = await response.json();
    setIsSubmitting(false);
    if (!response.ok) return setError(data.error ?? "Не удалось войти.");
    router.replace(searchParams.get("next") || "/admin/dashboard");
    router.refresh();
  }

  return <main className="paper-texture flex min-h-screen items-center justify-center p-4"><form onSubmit={submit} className="w-full max-w-md border border-[var(--ink)] bg-[var(--paper)] p-6 shadow-[6px_6px_0_var(--paper-dark)]"><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">Служебный доступ</p><h1 className="mt-2 font-serif text-3xl font-bold">Редакция Retro Pressa</h1><p className="mt-2 text-sm text-[var(--muted)]">Войдите, чтобы управлять лидами и материалами.</p>{needsSetup && <p className="mt-4 border border-[var(--accent)] bg-[#f7e1df] p-3 text-sm">Пароль администратора не настроен. Выполните <code className="text-xs">node scripts/hash-admin-password.mjs</code> и добавьте результат в <code className="text-xs">ADMIN_PASSWORD_HASH</code>.</p>}{error && <p className="mt-4 border border-[var(--accent)] bg-[#f7e1df] p-3 text-sm text-[var(--accent)]">{error}</p>}<label className="mt-5 block text-sm font-semibold">Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full border border-[var(--border)] bg-[var(--paper)] p-2 font-normal" /></label><label className="mt-4 block text-sm font-semibold">Пароль<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full border border-[var(--border)] bg-[var(--paper)] p-2 font-normal" /></label><button disabled={isSubmitting || needsSetup} className="mt-5 w-full bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--paper)] disabled:opacity-50">{isSubmitting ? "Входим…" : "Войти"}</button></form></main>;
}
