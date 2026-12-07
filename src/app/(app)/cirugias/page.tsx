import type { Metadata } from "next";
import clsx from "clsx";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { Badge, Card, CardHeader } from "@/components/ui/primitives";
import { DataTable, StatRow } from "@/components/ui/DataTable";
import { getDemoData, type Surgery } from "@/lib/demo/data";
import { patientNames } from "@/lib/demo/helpers";
import { formatDate, formatTime } from "@/lib/format";

export const metadata: Metadata = { title: "Cirugías" };

const DAY = 86_400_000;
const STATUS: Record<Surgery["status"], { label: string; tone: "gold" | "success" | "neutral" | "danger" }> = {
  programada: { label: "Programada", tone: "gold" },
  preparacion_completa: { label: "Lista para cirugía", tone: "success" },
  realizada: { label: "Realizada", tone: "neutral" },
  cancelada: { label: "Cancelada", tone: "danger" },
};

function Checklist({ s }: { s: Surgery }) {
  const ready = s.checklistDone === s.checklistTotal;
  return (
    <span className="inline-flex w-28 flex-col items-end gap-1">
      <span className={clsx("tabular text-[12px]", ready ? "text-success" : "text-stone")}>{ready ? "Completo" : `${s.checklistDone} de ${s.checklistTotal}`}</span>
      <span className="block h-1.5 w-full rounded-full bg-white/[0.06]">
        <span className={clsx("block h-full rounded-full", ready ? "bg-success" : "bg-gold-500")} style={{ width: `${(s.checklistDone / s.checklistTotal) * 100}%` }} />
      </span>
    </span>
  );
}

export default function CirugiasPage() {
  const data = getDemoData();
  const name = patientNames(data);
  const t = data.today.getTime();
  const upcoming = data.surgeries.filter((s) => s.date.getTime() >= t && s.status !== "cancelada");
  const week = upcoming.filter((s) => s.date.getTime() < t + 7 * DAY).length;
  const done = data.surgeries.filter((s) => s.status === "realizada");
  const yearDone = done.filter((s) => s.date.getTime() > t - 365 * DAY).length;
  const ready = upcoming.filter((s) => s.checklistDone === s.checklistTotal).length;

  const cols = [
    { header: "Paciente", cell: (s: Surgery) => name(s.patientId) },
    { header: "Procedimiento", cell: (s: Surgery) => <span className="text-graphite">{s.procedures.join(" + ")}</span>, hideOnMobile: true },
    { header: "Fecha", cell: (s: Surgery) => <span className="tabular">{formatDate(s.date, { weekday: "short", day: "numeric", month: "short" })} · {formatTime(s.date)}</span> },
    { header: "Centro quirúrgico", cell: (s: Surgery) => <span className="text-stone">{s.center.replace(" (demo)", "")}</span>, hideOnMobile: true },
    { header: "Estado", cell: (s: Surgery) => <Badge tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Badge> },
  ];

  return (
    <ModuleOverview href="/cirugias">
      <StatRow
        items={[
          { label: "Programadas", value: String(upcoming.length) },
          { label: "Esta semana", value: String(week) },
          { label: "Listas para cirugía", value: `${ready} de ${upcoming.length}`, tone: "success" },
          { label: "Realizadas en 12 meses", value: String(yearDone) },
        ]}
      />
      <Card>
        <CardHeader title="Programadas" subtitle="Con avance del checklist prequirúrgico" />
        <DataTable
          rows={upcoming}
          rowKey={(s) => s.id}
          rowHref={(s) => `/pacientes/${s.patientId}?tab=procedimientos`}
          columns={[...cols, { header: "Checklist", cell: (s: Surgery) => <Checklist s={s} />, align: "right" as const }]}
          empty="No hay cirugías programadas."
        />
      </Card>
      <Card>
        <CardHeader title="Realizadas recientemente" />
        <DataTable rows={[...done].reverse().slice(0, 12)} rowKey={(s) => s.id} rowHref={(s) => `/pacientes/${s.patientId}?tab=procedimientos`} columns={cols} />
      </Card>
    </ModuleOverview>
  );
}
