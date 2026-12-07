import type { Metadata } from "next";
import Link from "next/link";
import { Flag } from "lucide-react";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { Card, CardHeader } from "@/components/ui/primitives";
import { StatRow } from "@/components/ui/DataTable";
import { getDemoData, type FollowupVisit } from "@/lib/demo/data";
import { patientNames } from "@/lib/demo/helpers";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Seguimiento postoperatorio" };
const DAY = 86_400_000;

export default function SeguimientoPage() {
  const data = getDemoData();
  const name = patientNames(data);
  const proc = new Map(data.surgeries.map((s) => [s.id, s.procedures.join(" + ")]));
  const t = data.today.getTime();
  const pending = data.followups.filter((f) => !f.done);
  const overdue = pending.filter((f) => f.due.getTime() < t);
  const today = pending.filter((f) => f.due.getTime() >= t && f.due.getTime() < t + DAY);
  const week = pending.filter((f) => f.due.getTime() >= t + DAY && f.due.getTime() < t + 8 * DAY);
  const flagged = pending.filter((f) => f.flaggedByProfessional);

  const column = (title: string, subtitle: string, items: FollowupVisit[], tone: string) => (
    <Card className="flex flex-col">
      <CardHeader title={title} subtitle={subtitle} action={<span className={`tabular text-[20px] font-semibold ${tone}`}>{items.length}</span>} />
      {items.length === 0 ? (
        <p className="px-5 py-8 text-center text-[13px] text-stone">Sin controles.</p>
      ) : (
        <ul className="max-h-[520px] divide-y divide-line overflow-y-auto">
          {items.map((f) => (
            <li key={f.id}>
              <Link href={`/pacientes/${f.patientId}?tab=seguimiento`} className="block px-5 py-3 hover:bg-white/[0.025]">
                <span className="flex items-center justify-between gap-3">
                  <span className="truncate text-[13.5px] font-medium text-ink">{name(f.patientId)}</span>
                  <span className="shrink-0 rounded-full bg-gold-500/10 px-2 py-0.5 text-[11.5px] font-medium text-gold-300">{f.label}</span>
                </span>
                <span className="mt-0.5 block truncate text-[12px] text-stone">
                  {proc.get(f.surgeryId)} · {formatDate(f.due, { weekday: "short", day: "numeric", month: "short" })}
                </span>
                {f.flaggedByProfessional && (
                  <span className="mt-1 flex items-center gap-1.5 text-[12px] text-danger">
                    <Flag className="size-3.5" /> {f.flagNote}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );

  return (
    <ModuleOverview href="/seguimiento" subtitle="Controles generados según el protocolo de cada procedimiento: día 1, 3, 7, 15, 30, 60, 90, mes 6 y mes 12">
      <StatRow
        items={[
          { label: "Vencidos", value: String(overdue.length), tone: overdue.length ? "warning" : undefined },
          { label: "Para hoy", value: String(today.length) },
          { label: "Próximos 7 días", value: String(week.length) },
          { label: "Marcados para revisión", value: String(flagged.length), tone: flagged.length ? "warning" : undefined },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        {column("Vencidos", "Requieren contacto con el paciente", overdue, "text-warning")}
        {column("Hoy", "Controles programados para hoy", today, "text-ink")}
        {column("Próximos 7 días", "Para confirmar con anticipación", week, "text-ink")}
      </div>
      <p className="text-[12px] text-stone">Las alertas reflejan controles vencidos o casos marcados por un profesional. El sistema no emite diagnósticos.</p>
    </ModuleOverview>
  );
}
