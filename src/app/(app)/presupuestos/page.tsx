import type { Metadata } from "next";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { Badge, Card, CardHeader } from "@/components/ui/primitives";
import { DataTable, StatRow } from "@/components/ui/DataTable";
import { getDemoData, type Budget } from "@/lib/demo/data";
import { paidByBudget, patientNames } from "@/lib/demo/helpers";
import { formatCOP, formatCOPCompact, formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Presupuestos" };

const TONE: Record<Budget["status"], "gold" | "success" | "danger" | "neutral"> = { enviado: "gold", aceptado: "success", rechazado: "danger", borrador: "neutral" };
const LABEL: Record<Budget["status"], string> = { enviado: "En evaluación", aceptado: "Aceptado", rechazado: "No aceptado", borrador: "Borrador" };

export default function PresupuestosPage() {
  const data = getDemoData();
  const name = patientNames(data);
  const paid = paidByBudget(data);
  const sorted = [...data.budgets].sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
  const decided = data.budgets.filter((b) => b.status === "aceptado" || b.status === "rechazado");
  const rate = decided.length ? Math.round((decided.filter((b) => b.status === "aceptado").length / decided.length) * 100) : 0;
  const open = data.budgets.filter((b) => b.status === "enviado");

  return (
    <ModuleOverview href="/presupuestos" subtitle="Honorarios, quirófano, anestesia e insumos, con anticipo y plan de pagos">
      <StatRow
        items={[
          { label: "En evaluación", value: String(open.length) },
          { label: "Valor en evaluación", value: formatCOPCompact(open.reduce((s, b) => s + b.total, 0)) },
          { label: "Tasa de aceptación", value: `${rate} %`, tone: "success" },
          { label: "Presupuestos emitidos", value: String(data.budgets.length) },
        ]}
      />
      <Card>
        <CardHeader title="Presupuestos" subtitle="Del más reciente al más antiguo" />
        <DataTable
          rows={sorted.slice(0, 40)}
          rowKey={(b) => b.id}
          rowHref={(b) => `/pacientes/${b.patientId}?tab=presupuestos`}
          columns={[
            { header: "Paciente", cell: (b) => name(b.patientId) },
            { header: "Procedimientos", cell: (b) => <span className="text-graphite">{b.procedures.join(" + ")}</span>, hideOnMobile: true },
            { header: "Enviado", cell: (b) => <span className="text-stone">{formatDate(b.sentAt, { day: "numeric", month: "short", year: "numeric" })}</span>, hideOnMobile: true },
            { header: "Estado", cell: (b) => <Badge tone={TONE[b.status]}>{LABEL[b.status]}</Badge> },
            {
              header: "Pagado",
              cell: (b) => (b.status === "aceptado" ? <span className="text-stone">{Math.round(((paid.get(b.id) ?? 0) / b.total) * 100)} %</span> : <span className="text-stone">—</span>),
              align: "right",
              hideOnMobile: true,
            },
            { header: "Total", cell: (b) => <span className="font-medium text-ink">{formatCOP(b.total)}</span>, align: "right" },
          ]}
        />
      </Card>
    </ModuleOverview>
  );
}
