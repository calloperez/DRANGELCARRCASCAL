import type { Metadata } from "next";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { Card, CardHeader } from "@/components/ui/primitives";
import { BarList, DataTable, StatRow } from "@/components/ui/DataTable";
import { Sparkline } from "@/components/dashboard/Trend";
import { getDemoData } from "@/lib/demo/data";
import { paidByBudget, patientNames } from "@/lib/demo/helpers";
import { computeDashboard } from "@/lib/dashboard/metrics";
import { formatCOP, formatCOPCompact, formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Finanzas" };

export default function FinanzasPage() {
  const data = getDemoData();
  const m = computeDashboard(data);
  const name = patientNames(data);
  const paid = paidByBudget(data);
  const budgetById = new Map(data.budgets.map((b) => [b.id, b]));
  const now = new Date();
  const payments = data.payments.filter((p) => p.date <= now).sort((a, b) => b.date.getTime() - a.date.getTime());
  // Número de comprobante interno consecutivo por fecha
  const receiptNo = new Map([...payments].reverse().map((p, i) => [p.id, 1001 + i]));

  const balances = data.budgets
    .filter((b) => b.status === "aceptado")
    .map((b) => ({ b, due: b.total - (paid.get(b.id) ?? 0) }))
    .filter((x) => x.due > 0)
    .sort((a, b) => b.due - a.due);

  const byProc = new Map<string, number>();
  data.payments.forEach((p) => {
    const b = budgetById.get(p.budgetId);
    if (!b) return;
    b.procedures.forEach((pr) => byProc.set(pr, (byProc.get(pr) ?? 0) + p.amount / b.procedures.length));
  });

  return (
    <ModuleOverview href="/finanzas" subtitle="Pagos, comprobantes internos y saldos por paciente">
      <StatRow
        items={[
          { label: "Ingresos del mes", value: formatCOPCompact(m.kpis.incomeMonth), tone: "success" },
          { label: "Saldos por cobrar", value: formatCOPCompact(m.kpis.pendingBalance), tone: "warning" },
          { label: "Pacientes con saldo", value: String(m.kpis.patientsWithBalance) },
          { label: "Pagos registrados", value: String(payments.length) },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Ingresos por mes" subtitle="Últimos 6 meses" />
          <div className="p-5">
            <Sparkline values={m.incomeSeries.map((x) => x.valor)} labels={m.incomeSeries.map((x) => `${x.mes} ${formatCOPCompact(x.valor).replace("$", "")}`)} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Ingresos por procedimiento" subtitle="Acumulado" />
          <div className="p-5">
            <BarList items={[...byProc.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6)} format={formatCOPCompact} />
          </div>
        </Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Pagos recientes" />
          <DataTable
            rows={payments.slice(0, 15)}
            rowKey={(p) => p.id}
            rowHref={(p) => `/pacientes/${p.patientId}?tab=pagos`}
            columns={[
              { header: "Paciente", cell: (p) => name(p.patientId) },
              { header: "Fecha", cell: (p) => <span className="text-stone">{formatDate(p.date, { day: "numeric", month: "short" })}</span> },
              { header: "Comprobante", cell: (p) => <span className="tabular text-stone">N.º {receiptNo.get(p.id)}</span>, hideOnMobile: true },
              { header: "Valor", cell: (p) => <span className="font-medium text-ink">{formatCOP(p.amount)}</span>, align: "right" },
            ]}
          />
        </Card>
        <Card>
          <CardHeader title="Saldos pendientes" subtitle="Presupuestos aceptados con pago incompleto" />
          <DataTable
            rows={balances.slice(0, 15)}
            rowKey={(x) => x.b.id}
            rowHref={(x) => `/pacientes/${x.b.patientId}?tab=pagos`}
            columns={[
              { header: "Paciente", cell: (x) => name(x.b.patientId) },
              { header: "Saldo", cell: (x) => <span className="font-medium text-warning">{formatCOP(x.due)}</span>, align: "right" },
            ]}
            empty="No hay saldos pendientes."
          />
        </Card>
      </div>
    </ModuleOverview>
  );
}
