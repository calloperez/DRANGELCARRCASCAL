import type { Metadata } from "next";
import Link from "next/link";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { getDemoData, CRM_STAGES } from "@/lib/demo/data";
import { formatCOPCompact, initials } from "@/lib/format";

export const metadata: Metadata = { title: "CRM" };
const DAY = 86_400_000;

export default function CrmPage() {
  const data = getDemoData();
  const budget = new Map(data.budgets.map((b) => [b.patientId, b]));
  const stages = CRM_STAGES.filter((s) => s.key !== "inactivo");

  return (
    <ModuleOverview href="/crm" subtitle="Desde el primer contacto hasta el seguimiento, con su fuente de captación">
      <div className="-mx-4 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8 [scrollbar-width:thin]">
        <div className="flex gap-4">
          {stages.map((s) => {
            const items = data.patients
              .filter((p) => p.crmStage === s.key)
              .sort((a, b) => b.firstVisit.getTime() - a.firstVisit.getTime());
            const value = items.reduce((n, p) => n + (budget.get(p.id)?.total ?? 0), 0);
            return (
              <section key={s.key} className="flex w-[272px] shrink-0 flex-col rounded-[var(--radius-card)] border border-line bg-surface/60 backdrop-blur-md">
                <header className="border-b border-line px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[13.5px] font-semibold text-ink">{s.label}</h2>
                    <span className="tabular rounded-full bg-white/[0.06] px-2 text-[12px] text-graphite">{items.length}</span>
                  </div>
                  {value > 0 && <p className="tabular mt-0.5 text-[12px] text-gold-300">{formatCOPCompact(value)}</p>}
                </header>
                <ul className="max-h-[560px] space-y-2 overflow-y-auto p-3">
                  {items.slice(0, 12).map((p) => {
                    const b = budget.get(p.id);
                    const days = Math.max(0, Math.round((data.today.getTime() - p.firstVisit.getTime()) / DAY));
                    return (
                      <li key={p.id}>
                        <Link href={`/pacientes/${p.id}`} className="block rounded-xl border border-line bg-surface/90 p-3 transition hover:border-gold-500/50">
                          <span className="flex items-center gap-2.5">
                            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold-500/15 text-[11px] font-semibold text-gold-300">{initials(p.firstName, p.lastName)}</span>
                            <span className="truncate text-[13px] font-medium text-ink">{p.firstName} {p.lastName}</span>
                          </span>
                          <span className="mt-2 block truncate text-[12px] text-graphite">{b ? b.procedures.join(" + ") : "Procedimiento por definir"}</span>
                          <span className="mt-1 flex justify-between text-[11.5px] text-stone">
                            <span>{p.source}</span>
                            <span>{days === 0 ? "hoy" : `hace ${days} d`}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                  {items.length > 12 && <li className="px-1 pt-1 text-center text-[12px] text-stone">y {items.length - 12} más</li>}
                  {items.length === 0 && <li className="px-1 py-6 text-center text-[12px] text-stone">Sin pacientes en esta etapa</li>}
                </ul>
              </section>
            );
          })}
        </div>
      </div>
    </ModuleOverview>
  );
}
