import type { Metadata } from "next";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { Card, CardHeader } from "@/components/ui/primitives";
import { BarList, StatRow } from "@/components/ui/DataTable";
import { ActivityChart } from "@/components/dashboard/Charts";
import { getDemoData } from "@/lib/demo/data";
import { computeDashboard } from "@/lib/dashboard/metrics";

export const metadata: Metadata = { title: "Reportes" };

export default function ReportesPage() {
  const data = getDemoData();
  const m = computeDashboard(data);
  const sources = new Map<string, number>();
  data.patients.forEach((p) => sources.set(p.source, (sources.get(p.source) ?? 0) + 1));
  const operatedBySource = new Map<string, number>();
  const operated = new Set(data.surgeries.filter((s) => s.status === "realizada").map((s) => s.patientId));
  data.patients.filter((p) => operated.has(p.id)).forEach((p) => operatedBySource.set(p.source, (operatedBySource.get(p.source) ?? 0) + 1));

  const consults = data.appointments.filter((a) => a.start <= new Date() && a.status !== "cancelada");
  const noShow = consults.filter((a) => a.status === "inasistencia").length;
  const withBudget = data.budgets.length;
  const accepted = data.budgets.filter((b) => b.status === "aceptado").length;

  return (
    <ModuleOverview href="/reportes" subtitle="Indicadores de actividad, conversión y captación">
      <StatRow
        items={[
          { label: "Pacientes que recibieron presupuesto", value: `${Math.round((withBudget / data.patients.length) * 100)} %` },
          { label: "Presupuestos que terminan en cirugía", value: `${Math.round((accepted / Math.max(1, withBudget)) * 100)} %`, tone: "success" },
          { label: "Inasistencia a citas", value: `${((noShow / Math.max(1, consults.length)) * 100).toFixed(1)} %`, tone: "warning" },
          { label: "Pacientes operados", value: String(operated.size) },
        ]}
      />
      <Card>
        <CardHeader title="Actividad mensual" subtitle="Consultas atendidas, pacientes nuevos y cirugías" />
        <div className="p-4"><ActivityChart data={m.activity} /></div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="¿De dónde llegan los pacientes?" subtitle="Fuente de captación de todos los pacientes" />
          <div className="p-5"><BarList items={[...sources.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)} /></div>
        </Card>
        <Card>
          <CardHeader title="¿Qué fuente trae más cirugías?" subtitle="Pacientes operados según su fuente" />
          <div className="p-5"><BarList items={[...operatedBySource.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)} /></div>
        </Card>
      </div>
    </ModuleOverview>
  );
}
