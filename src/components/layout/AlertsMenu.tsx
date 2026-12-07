"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, Flag, Clock } from "lucide-react";

export type ShellAlert = { id: string; patientId: string; name: string; text: string; kind: "flag" | "overdue" };

/** Centro de alertas: controles vencidos y casos marcados por un profesional. */
export function AlertsMenu({ alerts }: { alerts: ShellAlert[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Alertas clínicas: ${alerts.length}`}
        className="relative grid size-10 place-items-center rounded-full border border-line bg-surface text-graphite transition hover:border-champagne"
      >
        <Bell className="size-[18px]" strokeWidth={1.6} />
        {alerts.length > 0 && (
          <span className="tabular absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-danger px-1 text-[10.5px] font-semibold text-white">
            {alerts.length}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_24px_60px_-12px_rgb(11_22_38/0.25)]">
          <div className="border-b border-line px-4 py-3">
            <p className="text-[14px] font-semibold text-ink">Alertas clínicas</p>
            <p className="text-[12px] text-stone">Controles vencidos y casos marcados para revisión</p>
          </div>
          {alerts.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-stone">Todo al día. No hay alertas pendientes.</p>
          ) : (
            <ul className="max-h-[360px] divide-y divide-line overflow-y-auto">
              {alerts.map((a) => (
                <li key={a.id}>
                  <Link href={`/pacientes/${a.patientId}`} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-ivory">
                    <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full ${a.kind === "flag" ? "bg-danger/12 text-danger" : "bg-warning/12 text-warning"}`}>
                      {a.kind === "flag" ? <Flag className="size-3.5" /> : <Clock className="size-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-graphite">{a.name}</span>
                      <span className="block text-[12px] text-stone">{a.text}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link href="/seguimiento" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-2.5 text-center text-[12.5px] font-medium text-gold-700 hover:bg-ivory">
            Ir a seguimiento postoperatorio
          </Link>
        </div>
      )}
    </div>
  );
}
