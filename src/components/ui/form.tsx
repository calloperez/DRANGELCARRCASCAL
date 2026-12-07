import clsx from "clsx";
import { Portal } from "./Portal";

export const inputCls = (error?: string | boolean, extra?: string) =>
  clsx(
    "h-11 w-full rounded-lg border bg-white/[0.03] px-3 text-[14px] text-ink placeholder:text-stone/60 focus:border-gold-500 focus:outline-none disabled:opacity-60",
    error ? "border-danger" : "border-line",
    extra,
  );

export function Field({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={clsx("block min-w-0", className)}>
      <span className="text-[12.5px] font-medium text-graphite">{label}</span>
      <span className="mt-1.5 block">{children}</span>
      {error ? <span className="mt-1 block text-[12px] text-danger">{error}</span> : hint ? <span className="mt-1 block text-[12px] text-stone">{hint}</span> : null}
    </label>
  );
}

export function SectionTitle({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-4">
      <h3 className="font-serif text-[22px] font-semibold leading-tight text-ink">{title}</h3>
      {description && <p className="mt-0.5 text-[12.5px] text-stone">{description}</p>}
    </div>
  );
}

export function GoldButton({ className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={clsx(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 text-[13.5px] font-semibold text-navy-950 transition hover:bg-gold-300 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    />
  );
}

export function GhostButton({ className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={clsx(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-line px-4 text-[13.5px] text-graphite transition hover:border-gold-500/60 hover:text-ink disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
    />
  );
}

export function Toast({ message, tone = "success" }: { message: string | null; tone?: "success" | "error" }) {
  if (!message) return null;
  return (
    <Portal>
    <div
      role="status"
      className={clsx(
        "fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-xl border px-4 py-2.5 text-[13.5px] shadow-2xl backdrop-blur md:bottom-8",
        tone === "success" ? "border-success/30 bg-[#0f2a22]/95 text-success" : "border-danger/30 bg-[#2a1414]/95 text-danger",
      )}
    >
      {message}
    </div>
    </Portal>
  );
}

export function escapeHtml(s: unknown) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
