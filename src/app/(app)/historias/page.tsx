import type { Metadata } from "next";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { LocalRecordsCard } from "@/components/modules/LocalRecordsCard";
import { Badge, Card, CardHeader } from "@/components/ui/primitives";
import { DataTable } from "@/components/ui/DataTable";
import { getDemoData } from "@/lib/demo/data";
import { ageFrom, formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Historias clínicas" };

export default function HistoriasPage() {
  const data = getDemoData();
  const lastVisit = new Map<string, Date>();
  data.appointments
    .filter((a) => a.status === "atendida" && a.start <= new Date())
    .forEach((a) => {
      const prev = lastVisit.get(a.patientId);
      if (!prev || a.start > prev) lastVisit.set(a.patientId, a.start);
    });
  const plan = new Map(data.budgets.map((b) => [b.patientId, b.procedures.join(" + ")]));
  const surgeryDone = new Set(data.surgeries.filter((s) => s.status === "realizada").map((s) => s.patientId));

  const rows = data.patients
    .filter((p) => lastVisit.has(p.id))
    .map((p) => ({ p, last: lastVisit.get(p.id)! }))
    .sort((a, b) => b.last.getTime() - a.last.getTime());

  return (
    <ModuleOverview href="/historias" subtitle={`${rows.length} historias clínicas activas · registro versionado con autor, fecha y hora`}>
      <LocalRecordsCard demoNames={Object.fromEntries(data.patients.map((p) => [p.id, `${p.firstName} ${p.lastName}`]))} />
      <Card>
        <CardHeader title="Actualizadas recientemente" subtitle="Ordenadas por la última atención registrada" />
        <DataTable
          rows={rows.slice(0, 40)}
          rowKey={(r) => r.p.id}
          rowHref={(r) => `/pacientes/${r.p.id}?tab=historia`}
          columns={[
            { header: "Paciente", cell: (r) => `${r.p.firstName} ${r.p.lastName}` },
            { header: "Edad", cell: (r) => `${ageFrom(r.p.birthDate, data.today)} años`, hideOnMobile: true },
            { header: "Plan terapéutico", cell: (r) => <span className="text-stone">{plan.get(r.p.id) ?? "En valoración"}</span>, hideOnMobile: true },
            { header: "Estado", cell: (r) => (surgeryDone.has(r.p.id) ? <Badge tone="success">Posoperatorio</Badge> : <Badge tone="gold">Preoperatorio</Badge>) },
            { header: "Última atención", cell: (r) => formatDate(r.last, { day: "numeric", month: "short", year: "numeric" }), align: "right" },
          ]}
        />
      </Card>
    </ModuleOverview>
  );
}
