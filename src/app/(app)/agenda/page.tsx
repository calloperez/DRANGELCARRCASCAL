import type { Metadata } from "next";
import Link from "next/link";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { OnlineRequests } from "@/components/modules/OnlineRequests";
import { Badge, Card, CardHeader } from "@/components/ui/primitives";
import { APPOINTMENT_TYPES, getDemoData } from "@/lib/demo/data";
import { formatDate, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Agenda" };

const DAY = 86_400_000;

export default function AgendaPage() {
  const data = getDemoData();
  const byId = new Map(data.patients.map((p) => [p.id, p]));
  const days = Array.from({ length: 7 }, (_, i) => {
    const start = new Date(data.today.getTime() + i * DAY);
    const end = new Date(start.getTime() + DAY);
    return {
      start,
      items: data.appointments.filter((a) => a.start >= start && a.start < end && a.status !== "cancelada"),
    };
  });

  return (
    <ModuleOverview href="/agenda">
      <OnlineRequests />
      <Card>
        <CardHeader title="Próximos 7 días" subtitle="Citas por día, con color según el tipo de consulta" />
        <div className="flex flex-wrap gap-x-4 gap-y-2 border-b border-line px-5 py-3">
          {Object.values(APPOINTMENT_TYPES).map((t) => (
            <span key={t.label} className="inline-flex items-center gap-1.5 text-[12px] text-stone">
              <span className="size-2.5 rounded-full" style={{ background: t.color }} /> {t.label}
            </span>
          ))}
        </div>
        <div className="divide-y divide-line">
          {days.map((d, i) => (
            <section key={i} className="grid gap-3 px-5 py-4 sm:grid-cols-[140px_minmax(0,1fr)]">
              <h3 className="text-[13px] font-semibold text-ink first-letter:uppercase">
                {i === 0 ? "Hoy" : formatDate(d.start, { weekday: "long" })}
                <span className="block text-[12px] font-normal text-stone">{formatDate(d.start, { day: "numeric", month: "long" })}</span>
              </h3>
              {d.items.length === 0 ? (
                <p className="text-[13px] text-stone">Sin citas.</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {d.items.map((a) => {
                    const p = byId.get(a.patientId);
                    const t = APPOINTMENT_TYPES[a.type];
                    return (
                      <li key={a.id}>
                        <Link
                          href={`/pacientes/${a.patientId}`}
                          className="flex items-center gap-2 rounded-lg border border-line bg-ivory py-1.5 pl-2 pr-3 text-[12.5px] hover:border-champagne"
                          style={{ borderLeft: `3px solid ${t.color}` }}
                        >
                          <span className="tabular font-semibold text-ink">{formatTime(a.start)}</span>
                          <span className="text-graphite">{p ? `${p.firstName} ${p.lastName.split(" ")[0]}` : "—"}</span>
                          {a.status === "pendiente" && <Badge tone="gold">sin confirmar</Badge>}
                          {a.status === "inasistencia" && <Badge tone="danger">inasistencia</Badge>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      </Card>
    </ModuleOverview>
  );
}
