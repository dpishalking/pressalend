import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import clsx from "clsx";

type FieldProps = { label: string; error?: string; className?: string };

export function Input({ label, error, className, ...props }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  return <label className={clsx("grid gap-1.5 text-sm font-semibold", className)}>{label}<input className="min-h-11 border border-[var(--border)] bg-[var(--paper)] px-3 font-normal outline-none focus:border-[var(--ink)]" {...props} />{error ? <span className="font-normal text-[var(--accent)]">{error}</span> : null}</label>;
}

export function Select({ label, error, className, children, ...props }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  return <label className={clsx("grid gap-1.5 text-sm font-semibold", className)}>{label}<select className="min-h-11 border border-[var(--border)] bg-[var(--paper)] px-3 font-normal outline-none focus:border-[var(--ink)]" {...props}>{children}</select>{error ? <span className="font-normal text-[var(--accent)]">{error}</span> : null}</label>;
}

export function Textarea({ label, error, className, ...props }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <label className={clsx("grid gap-1.5 text-sm font-semibold", className)}>{label}<textarea className="min-h-28 border border-[var(--border)] bg-[var(--paper)] p-3 font-normal outline-none focus:border-[var(--ink)]" {...props} />{error ? <span className="font-normal text-[var(--accent)]">{error}</span> : null}</label>;
}

export function Checkbox({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="flex min-h-11 items-center gap-3 text-sm"><input className="size-5 accent-[var(--accent)]" type="checkbox" {...props} /><span>{label}</span></label>;
}
