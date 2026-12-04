import type { ComponentProps, ReactNode } from "react";

export function Field({
  label,
  hint,
  error,
  ...input
}: { label: string; hint?: string; error?: string | null } & ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink/85">
        {label}
        {input.required && <span className="text-danger"> *</span>}
      </span>
      <input
        {...input}
        aria-invalid={error ? true : undefined}
        className={`block w-full min-w-0 rounded-xl border bg-surface px-3.5 py-3 text-base outline-none transition focus:ring-2 disabled:bg-raised ${
          error ? "border-danger focus:border-danger focus:ring-danger/25" : "border-line focus:border-ember focus:ring-ember/25"
        }`}
      />
      {error ? (
        <span className="mt-1 block text-xs font-medium text-danger">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs text-dim">{hint}</span>
      )}
    </label>
  );
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: { variant?: "primary" | "secondary" | "danger" | "ghost" } & ComponentProps<"button">) {
  const styles = {
    primary: "bg-ember text-white shadow-lg shadow-ember/25 active:bg-ember-deep",
    secondary: "bg-surface text-ink ring-1 ring-line active:bg-raised",
    danger: "bg-danger text-white active:bg-danger/80",
    ghost: "text-ember active:bg-ember/10",
  }[variant];
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-semibold transition disabled:opacity-50 ${styles} ${className}`}
    />
  );
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "bg-danger/10 text-danger ring-danger/30",
    success: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30",
    info: "bg-sky-500/10 text-sky-300 ring-sky-500/30",
  }[kind];
  return <div className={`rounded-xl px-3.5 py-3 text-sm ring-1 ${styles}`}>{children}</div>;
}

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div {...props} className={`rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-line ${className}`} />;
}

export function PageHeader({ title, back, action }: { title: string; back?: ReactNode; action?: ReactNode }) {
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-b border-line bg-surface/90 px-4 backdrop-blur">
      {back}
      <h1 className="flex-1 truncate text-lg font-bold tracking-wide text-gold">{title}</h1>
      {action}
    </header>
  );
}

/**
 * Group heading inside a form: label + hairline, optional explanation below.
 * Keeps grouped inputs full width (no inset box).
 */
export function SectionTitle({ children, description }: { children: ReactNode; description?: ReactNode }) {
  return (
    <div className="pt-2">
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-gold">{children}</span>
        <span className="h-px flex-1 bg-line" />
      </div>
      {description && <p className="mt-1.5 text-sm text-dim">{description}</p>}
    </div>
  );
}
