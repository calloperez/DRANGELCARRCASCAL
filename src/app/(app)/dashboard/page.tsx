import type { Metadata } from "next";
import Link from "next/link";
import {
  Users,
  UserPlus,
  CalendarCheck,
  Scissors,
  HeartPulse,
  ClipboardList,
  Send,
  BadgeCheck,
  TrendingUp,
  Wallet,
  AlertTriangle,
  Flag,
  ArrowRight,
} from "lucide-react";
import { Badge, Card, CardHeader, KpiCard, PageHeader } from "@/components/ui/primitives";
import { ActivityChart, FunnelChart, ProceduresChart } from "@/components/dashboard/Charts";
import { APPOINTMENT_TYPES, getDemoData, type AppointmentStatus } from "@/lib/demo/data";
import { computeDashboard } from "@/lib/dashboard/metrics";
import { formatCOPCompact, formatDate, formatInt, formatLongDate, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

const STATUS: Record<AppointmentStatus, { label: string; tone: "success" | "gold" | "neutral" | "danger" }> = {
  confirmada: { label: "Confirmada", tone: "success" },
  pendiente: { label: "Sin confirmar", tone: "gold" },
  atendida: { label: "Atendida", tone: "neutral" },
  inasistencia: { label: "Inasistencia", tone: "danger" },
  cancelada: { label: "Cancelada", tone: "neutral" },
};

export default function DashboardPage() {
  const data = getDemoData();
  const m = computeDashboard(data);
  const byId = new Map(data.patients.map((p) => [p.id, p]));
  const name = (id: string) => {
    const p = byId.get(id);
    return p ? `${p.firstName} ${p.lastName}` : "—";
  };
  const k = m.kpis;
  const acceptance = k.budgetsSent ? Math.round((k.budgetsAccepted / k.budgetsSent) * 100) : 0;
  const alertCount = m.alerts.overdue.length + m.alerts.flagged.length;
  const hour = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Bogota" }));
  const greeting = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";

  return (
    <>
      <PageHeader title={`${greeting}, Dr. Carrascal`} subtitle={formatLongDate(data.today)} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard label="Pacientes registrados" value={formatInt(k.totalPatients)} icon={Users} href="/pacientes" />
        <KpiCard label="Pacientes nuevos del mes" value={formatInt(k.newPatientsMonth)} hint="Primera consulta este mes" icon={UserPlus} href="/pacientes" />
        <KpiCard label="Consultas de hoy" value={formatInt(k.todayConsults)} icon={CalendarCheck} tone="gold" href="/agenda" />
        <KpiCard label="Próximas cirugías" value={formatInt(k.upcomingSurgeries)} hint="Próximos 30 días" icon={Scissors} href="/cirugias" />
        <KpiCard label="En seguimiento postoperatorio" value={formatInt(k.inFollowup)} icon={HeartPulse} href="/seguimiento" />
        <KpiCard
          label="Controles pendientes"
          value={formatInt(k.pendingFollowups)}
          hint={k.overdueFollowups ? `${k.overdueFollowups} vencidos` : "Próximos 7 días"}
          icon={ClipboardList}
          tone={k.overdueFollowups ? "warning" : "neutral"}
          href="/seguimiento"
        />
        <KpiCard label="Presupuestos enviados" value={formatInt(k.budgetsSent)} hint="Este mes" icon={Send} href="/presupuestos" />
        <KpiCard label="Presupuestos aceptados" value={formatInt(k.budgetsAccepted)} hint={`${acceptance} % de aceptación`} icon={BadgeCheck} href="/presupuestos" />
        <KpiCard label="Ingresos del mes" value={formatCOPCompact(k.incomeMonth)} hint="Pagos registrados" icon={TrendingUp} tone="gold" href="/finanzas" />
        <KpiCard label="Pagos pendientes" value={formatCOPCompact(k.pendingBalance)} hint={`${k.patientsWithBalance} pacientes con saldo`} icon={Wallet} href="/finanzas" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Agenda de hoy"
            subtitle={`${m.todayAppointments.length} citas`}
            action={<Link href="/agenda" className="inline-flex items-center gap-1 text-[13px] font-medium text-gold-700 hover:underline">Ver agenda <ArrowRight className="size-3.5" /></Link>}
          />
          <ol className="divide-y divide-line">
            {m.todayAppointments.map((a) => {
              const t = APPOINTMENT_TYPES[a.type];
              const s = STATUS[a.status];
              return (
                <li key={a.id} className="flex items-center gap-4 px-5 py-3">
                  <span className="tabular w-12 shrink-0 text-[13px] font-semibold text-navy-950">{formatTime(a.start)}</span>
                  <span className="h-9 w-[3px] shrink-0 rounded-full" style={{ background: t.color }} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/pacientes/${a.patientId}`} className="block truncate text-[13.5px] font-medium text-graphite hover:text-gold-700">
                      {name(a.patientId)}
                    </Link>
                    <div className="truncate text-[12px] text-stone">{t.label} · {a.durationMin} min</div>
                  </div>
                  <Badge tone={s.tone}>{s.label}</Badge>
                </li>
              );
            })}
          </ol>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="Alertas" subtitle="Requieren revisión del cirujano" action={alertCount ? <Badge tone="warning">{alertCount}</Badge> : undefined} />
            {alertCount === 0 ? (
              <p className="px-5 py-6 text-[13px] text-stone">No hay controles vencidos ni casos marcados.</p>
            ) : (
              <ul className="divide-y divide-line">
                {m.alerts.flagged.map((f) => (
                  <li key={f.id} className="flex gap-3 px-5 py-3">
                    <Flag className="mt-0.5 size-4 shrink-0 text-danger" />
                    <div className="min-w-0">
                      <Link href={`/pacientes/${f.patientId}`} className="text-[13.5px] font-medium text-graphite hover:text-gold-700">{name(f.patientId)}</Link>
                      <div className="text-[12px] text-stone">{f.label} · {f.flagNote}</div>
                    </div>
                  </li>
                ))}
                {m.alerts.overdue.slice(0, 6).map((f) => (
                  <li key={f.id} className="flex gap-3 px-5 py-3">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                    <div className="min-w-0">
                      <Link href={`/pacientes/${f.patientId}`} className="text-[13.5px] font-medium text-graphite hover:text-gold-700">{name(f.patientId)}</Link>
                      <div className="text-[12px] text-stone">Control {f.label} vencido desde el {formatDate(f.due)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-line px-5 py-2.5 text-[11.5px] text-stone">
              Las alertas solo reflejan controles vencidos o casos marcados por un profesional. El sistema no emite diagnósticos.
            </p>
          </Card>

          <Card>
            <CardHeader title="Próximas cirugías" subtitle="Próximos 30 días" />
            {m.upcomingSurgeries.length === 0 ? (
              <p className="px-5 py-6 text-[13px] text-stone">No hay cirugías programadas.</p>
            ) : (
              <ul className="divide-y divide-line">
                {m.upcomingSurgeries.map((s) => (
                  <li key={s.id} className="flex items-center gap-4 px-5 py-3">
                    <div className="w-12 shrink-0 text-center leading-tight">
                      <div className="text-[18px] font-semibold text-navy-950">{formatDate(s.date, { day: "numeric" })}</div>
                      <div className="text-[11px] uppercase text-stone">{formatDate(s.date, { month: "short" })}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-medium text-graphite">{name(s.patientId)}</div>
                      <div className="truncate text-[12px] text-stone">{s.procedures.join(" + ")}</div>
                    </div>
                    <div className="w-20 shrink-0 text-right">
                      <div className="tabular text-[12px] text-stone">Checklist {s.checklistDone}/{s.checklistTotal}</div>
                      <div className="mt-1 h-1.5 rounded-full bg-champagne-50">
                        <div className="h-full rounded-full bg-gold-500" style={{ width: `${(s.checklistDone / s.checklistTotal) * 100}%` }} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 2xl:grid-cols-[1.2fr_1fr_0.8fr]">
        <Card>
          <CardHeader title="Actividad mensual" subtitle="Últimos 6 meses" />
          <div className="p-4">
            <ActivityChart data={m.activity} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Procedimientos más realizados" subtitle="Últimos 12 meses" />
          <div className="p-4">
            <ProceduresChart data={m.topProcedures} />
          </div>
        </Card>
        <Card className="lg:col-span-2 2xl:col-span-1">
          <CardHeader title="Evolución de pacientes" subtitle="Pacientes por etapa" />
          <div className="p-5">
            <FunnelChart data={m.funnel} />
          </div>
        </Card>
      </div>
    </>
  );
}
