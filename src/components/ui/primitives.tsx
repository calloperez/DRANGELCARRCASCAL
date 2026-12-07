import clsx from "clsx";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

export function Card({ className, children, id }: { className?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className={clsx("rounded-[var(--radius-card)] border border-line bg-surface/80 shadow-[var(--shadow-card)] backdrop-blur-md", className)}>
      {children}
    </section>
  );
}

export function CardHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div>
        <h2 className="text-[15px] font-semibold text-graphite">{title}</h2>
        {subtitle && <p className="mt-0.5 text-[13px] text-stone">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-serif text-[28px] font-semibold leading-tight text-ink sm:text-[34px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone first-letter:uppercase">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

type Tone = "neutral" | "gold" | "success" | "warning" | "danger" | "navy";
const TONES: Record<Tone, string> = {
  neutral: "bg-champagne-50 text-stone border-line",
  gold: "bg-champagne-50 text-gold-700 border-champagne",
  success: "bg-success/12 text-success border-success/25",
  warning: "bg-warning/12 text-warning border-warning/25",
  danger: "bg-danger/12 text-danger border-danger/25",
  navy: "bg-gold-500/15 text-gold-300 border-gold-500/40",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={clsx("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11.5px] font-medium", TONES[tone])}>
      {children}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "neutral",
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: "neutral" | "gold" | "warning" | "danger";
  href?: string;
}) {
  const body = (
    <div className="flex h-full flex-col justify-between gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium text-stone">{label}</span>
        <span
          className={clsx(
            "grid size-8 shrink-0 place-items-center rounded-lg",
            tone === "gold" && "bg-gold-500/15 text-gold-300",
            tone === "neutral" && "bg-champagne-50 text-gold-700",
            tone === "warning" && "bg-warning/12 text-warning",
            tone === "danger" && "bg-danger/12 text-danger",
          )}
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </span>
      </div>
      <div>
        <div className="tabular text-[26px] font-semibold leading-none tracking-tight text-ink">{value}</div>
        {hint && <div className="mt-1.5 text-[12px] text-stone">{hint}</div>}
      </div>
    </div>
  );
  return (
    <Card className="h-full transition hover:border-champagne hover:shadow-md">
      {href ? (
        <Link href={href} className="block h-full rounded-[var(--radius-card)]">
          {body}
        </Link>
      ) : (
        body
      )}
    </Card>
  );
}

export function Button({
  variant = "primary",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }) {
  return (
    <button
      {...props}
      className={clsx(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-gold-500 text-navy-950 hover:bg-gold-300",
        variant === "secondary" && "border border-line bg-surface text-graphite hover:border-champagne hover:bg-champagne-50",
        variant === "ghost" && "text-stone hover:bg-champagne-50 hover:text-graphite",
        className,
      )}
    />
  );
}
