import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Flag } from "lucide-react";
import clsx from "clsx";
import { Badge, Card, CardHeader } from "@/components/ui/primitives";
import { ActivityChart, FunnelChart, ProceduresChart } from "@/components/dashboard/Charts";
import { DayHero, type HeroAppointment } from "@/components/dashboard/DayHero";
import { Sparkline } from "@/components/dashboard/Trend";
import { APPOINTMENT_TYPES, getDemoData, type AppointmentStatus } from "@/lib/demo/data";
import { computeDashboard } from "@/lib/dashboard/metrics";
import { formatCOP, formatCOPCompact, formatDate, formatInt, formatLongDate, formatTime, initials } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

const STATUS: Record<AppointmentStatus, { label: string; tone: "success" | "gold" | "neutral" | "danger" }> = {
  confirmada: { label: "Confirmada", tone: "success" },
  pendiente: { label: "Sin confirmar", tone: "gold" },
  atendida: { label: "Atendida", tone: "neutral" },
  inasistencia: { label: "Inasistencia", tone: "danger" },
  cancelada: { label: "Cancelada", tone: "neutral" },
};

function Metric({
  label,
  value,
  detail,
  href,
  tone,
}: {
  label: string;
  value: string;
  detail?: React.ReactNode;
  href: string;
  tone?: "warning";
}) {
  return (
    <Link href={href} className="group flex flex-col justify-between gap-3 bg-surface px-5 py-5 transition-colors hover:bg-ivory">
      <span className="text-[12.5px] text-stone group-hover:text-graphite">{label}</span>
      <span>
        <span className={clsx("tabular block text-[30px] font-semibold leading-none tracking-tight", tone === "warning" ? "text-warning" : "text-ink")}>
          {value}
        </span>
        {detail && <span className="mt-2 block text-[12px] leading-snug text-stone">{detail}</span>}
      </span>
    </Link>
  );
}

export default function DashboardPage() {
  const data = getDemoData();
  const m = computeDashboard(data);
  const byId = new Map(data.patients.map((p) => [p.id, p]));
  const patientName = (id: string) => {
    const p = byId.get(id);
    return p ? `${p.firstName} ${p.lastName}` : "—";
  };
  const k = m.kpis;
  const acceptance = k.budgetsSent ? Math.round((k.budgetsAccepted / k.budgetsSent) * 100) : 0;
  const alertCount = m.alerts.flagged.length + m.alerts.overdue.filter((f) => !f.flaggedByProfessional).length;

  const now = new Date();
  const hour = Number(now.toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Bogota" }));
  const greeting = hour < 12 ? "Buenos días, Dr. Carrascal" : hour < 19 ? "Buenas tardes, Dr. Carrascal" : "Buenas noches, Dr. Carrascal";

  const heroAppointments: HeroAppointment[] = m.todayAppointments.map((a) => {
    const t = APPOINTMENT_TYPES[a.type];
    return {
      id: a.id,
      patientId: a.patientId,
      name: patientName(a.patientId),
      typeLabel: t.label,
      color: t.color,
      hour: (a.start.getTime() - data.today.getTime()) / 3_600_000,
      duration: a.durationMin,
      time: formatTime(a.start),
      done: a.status === "atendida" || a.start < now,
    };
  });

  const next = m.nextAppointment;
  const remaining = m.todayAppointments.filter((a) => a.start >= now).length;
  const summary = (
    <>
      {remaining > 0 ? (
        <>Quedan <strong className="font-semibold text-white">{remaining} de {m.todayAppointments.length} citas</strong> hoy</>
      ) : (
        <>La agenda de hoy está completa: <strong className="font-semibold text-white">{m.todayAppointments.length} citas</strong></>
      )}
      {k.surgeriesNext7 > 0 && <> y {k.surgeriesNext7 === 1 ? "hay 1 cirugía" : `hay ${k.surgeriesNext7} cirugías`} en los próximos 7 días</>}.
      {next && (
        <span className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px]">
          <span className="rounded-full border border-gold-500/40 bg-gold-500/10 px-2.5 py-0.5 text-[12px] font-medium text-gold-300">Siguiente {formatTime(next.start)}</span>
          <Link href={`/pacientes/${next.patientId}`} className="font-medium text-white underline-offset-4 hover:underline">
            {patientName(next.patientId)}
          </Link>
          <span className="text-[#aab3c2]">{APPOINTMENT_TYPES[next.type].label.toLowerCase()}</span>
        </span>
      )}
    </>
  );

  return (
    <div className="space-y-6">
      <DayHero
        greeting={greeting}
        dateLabel={formatLongDate(data.today)}
        dayStartMs={data.today.getTime()}
        appointments={heroAppointments}
        summary={summary}
      />

      {/* Indicadores del consultorio */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 xl:grid-cols-6">
          <Metric
            label="Pacientes registrados"
            value={formatInt(k.totalPatients)}
            detail={<><span className="font-medium text-graphite">{k.newPatientsMonth} nuevos</span> este mes</>}
            href="/pacientes"
          />
          <Metric label="Consultas de hoy" value={formatInt(k.todayConsults)} detail={`${remaining} por atender`} href="/agenda" />
          <Metric label="Próximas cirugías" value={formatInt(k.upcomingSurgeries)} detail={`En 30 días · ${k.surgeriesNext7} esta semana`} href="/cirugias" />
          <Metric label="En seguimiento" value={formatInt(k.inFollowup)} detail="Pacientes postoperatorios" href="/seguimiento" />
          <Metric
            label="Controles pendientes"
            value={formatInt(k.pendingFollowups)}
            detail={k.overdueFollowups ? <span className="font-medium text-warning">{k.overdueFollowups} vencidos</span> : "Próximos 7 días"}
            href="/seguimiento"
            tone={k.overdueFollowups ? "warning" : undefined}
          />
          <Metric
            label="Presupuestos del mes"
            value={`${k.budgetsAccepted}/${k.budgetsSent}`}
            detail={`Aceptados / enviados · ${acceptance} %`}
            href="/presupuestos"
          />
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Agenda de hoy */}
        <Card>
          <CardHeader
            title="Agenda de hoy"
            subtitle={`${m.todayAppointments.length} citas · ${formatDate(data.today, { weekday: "long", day: "numeric", month: "long" })}`}
            action={
              <Link href="/agenda" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-medium text-gold-700 hover:bg-champagne-50">
                Abrir agenda <ArrowRight className="size-3.5" />
              </Link>
            }
          />
          <ol className="relative max-h-[680px] overflow-y-auto px-2 py-2 [scrollbar-width:thin]">
            {m.todayAppointments.map((a) => {
              const t = APPOINTMENT_TYPES[a.type];
              const past = a.start < now && a.id !== next?.id;
              // En la demo, las citas ya pasadas de hoy se muestran como atendidas
              const s = STATUS[past && a.status !== "inasistencia" ? "atendida" : a.status];
              const isNext = a.id === next?.id;
              const p = byId.get(a.patientId);
              return (
                <li key={a.id}>
                  <Link
                    href={`/pacientes/${a.patientId}`}
                    className={clsx(
                      "grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-4 rounded-xl px-3 py-2.5 transition-colors hover:bg-ivory",
                      isNext && "bg-champagne-50/70 ring-1 ring-champagne hover:bg-champagne-50",
                      past && "opacity-55",
                    )}
                  >
                    <span className="tabular text-[13.5px] font-semibold text-ink">{formatTime(a.start)}</span>
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className="grid size-9 shrink-0 place-items-center rounded-full text-[11.5px] font-semibold text-white"
                        style={{ background: t.color }}
                      >
                        {p ? initials(p.firstName, p.lastName) : "—"}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-medium text-graphite">{patientName(a.patientId)}</span>
                        <span className="block truncate text-[12px] text-stone">
                          {t.label} · {a.durationMin} min
                        </span>
                      </span>
                    </span>
                    {isNext ? <Badge tone="navy">Siguiente</Badge> : <Badge tone={s.tone}>{s.label}</Badge>}
                  </Link>
                </li>
              );
            })}
          </ol>
        </Card>

        <div className="flex flex-col gap-6">
          {/* Finanzas */}
          <Card className="overflow-hidden">
            <div className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[12.5px] text-stone">Ingresos del mes</p>
                  <p className="tabular mt-1.5 text-[34px] font-semibold leading-none tracking-tight text-ink">{formatCOPCompact(k.incomeMonth)}</p>
                  <div className="mt-2">
                    <p className="text-[12px] text-stone">
                      Mismo tramo del mes anterior: <span className="tabular font-medium text-graphite">{formatCOPCompact(k.incomePrevSpan)}</span>
                    </p>
                  </div>
                </div>
                <Link href="/finanzas" className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-medium text-gold-700 hover:bg-champagne-50">
                  Finanzas
                </Link>
              </div>
              <Sparkline className="mt-4" values={m.incomeSeries.map((x) => x.valor)} labels={m.incomeSeries.map((x) => x.mes)} />
            </div>
            <dl className="grid grid-cols-2 border-t border-line bg-ivory/60">
              <div className="border-r border-line px-5 py-4">
                <dt className="text-[12px] text-stone">Saldos por cobrar</dt>
                <dd className="tabular mt-1 text-[17px] font-semibold text-ink" title={formatCOP(k.pendingBalance)}>
                  {formatCOPCompact(k.pendingBalance)}
                </dd>
              </div>
              <div className="px-5 py-4">
                <dt className="text-[12px] text-stone">Pacientes con saldo</dt>
                <dd className="tabular mt-1 text-[17px] font-semibold text-ink">{k.patientsWithBalance}</dd>
              </div>
            </dl>
          </Card>

          {/* Alertas */}
          <Card>
            <CardHeader title="Requiere su revisión" subtitle="Controles vencidos y casos marcados por el equipo" action={alertCount ? <Badge tone="warning">{alertCount}</Badge> : undefined} />
            {alertCount === 0 ? (
              <p className="px-5 py-6 text-[13px] text-stone">Todo al día. No hay controles vencidos ni casos marcados.</p>
            ) : (
              <ul className="divide-y divide-line">
                {m.alerts.flagged.map((f) => (
                  <li key={f.id}>
                    <Link href={`/pacientes/${f.patientId}`} className="flex gap-3 px-5 py-3 hover:bg-ivory">
                      <Flag className="mt-0.5 size-4 shrink-0 text-danger" />
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-medium text-graphite">{patientName(f.patientId)}</span>
                        <span className="block text-[12px] text-stone">{f.label}: {f.flagNote}</span>
                      </span>
                    </Link>
                  </li>
                ))}
                {m.alerts.overdue.filter((f) => !f.flaggedByProfessional).slice(0, 5).map((f) => (
                  <li key={f.id}>
                    <Link href={`/pacientes/${f.patientId}`} className="flex gap-3 px-5 py-3 hover:bg-ivory">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-medium text-graphite">{patientName(f.patientId)}</span>
                        <span className="block text-[12px] text-stone">Control {f.label} vencido desde el {formatDate(f.due)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-line px-5 py-2.5 text-[11.5px] leading-snug text-stone">
              El sistema avisa, no diagnostica. La valoración clínica es siempre del cirujano.
            </p>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Próximas cirugías" subtitle="Próximos 30 días, con avance del checklist prequirúrgico" />
          {m.upcomingSurgeries.length === 0 ? (
            <p className="px-5 py-6 text-[13px] text-stone">No hay cirugías programadas en los próximos 30 días.</p>
          ) : (
            <ul className="divide-y divide-line">
              {m.upcomingSurgeries.map((s) => {
                const ready = s.checklistDone === s.checklistTotal;
                return (
                  <li key={s.id}>
                    <Link href={`/pacientes/${s.patientId}?tab=procedimientos`} className="grid grid-cols-[52px_minmax(0,1fr)_96px] items-center gap-4 px-5 py-3.5 hover:bg-ivory">
                      <span className="rounded-lg border border-line bg-ivory py-1.5 text-center leading-none">
                        <span className="block text-[18px] font-semibold text-ink">{formatDate(s.date, { day: "numeric" })}</span>
                        <span className="mt-1 block text-[11px] text-stone">{formatDate(s.date, { month: "short" }).replace(".", "")}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-medium text-graphite">{patientName(s.patientId)}</span>
                        <span className="block truncate text-[12px] text-stone">{s.procedures.join(" + ")}</span>
                      </span>
                      <span className="text-right">
                        <span className={clsx("tabular block text-[12px]", ready ? "font-medium text-success" : "text-stone")}>
                          {ready ? "Lista" : `${s.checklistDone} de ${s.checklistTotal}`}
                        </span>
                        <span className="mt-1.5 block h-1.5 rounded-full bg-champagne-50">
                          <span className={clsx("block h-full rounded-full", ready ? "bg-success" : "bg-gold-500")} style={{ width: `${(s.checklistDone / s.checklistTotal) * 100}%` }} />
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="Actividad mensual" subtitle="Consultas atendidas, pacientes nuevos y cirugías, últimos 6 meses" />
          <div className="p-4">
            <ActivityChart data={m.activity} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Procedimientos más realizados" subtitle="Cirugías de los últimos 12 meses" />
          <div className="p-4">
            <ProceduresChart data={m.topProcedures} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Pacientes por etapa" subtitle="Del primer contacto al seguimiento" />
          <div className="p-5">
            <FunnelChart data={m.funnel} />
          </div>
        </Card>
      </div>
    </div>
  );
}
