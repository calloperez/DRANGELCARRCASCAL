import type { Metadata } from "next";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { PatientTable } from "@/components/modules/PatientTable";
import { CRM_STAGES, getDemoData } from "@/lib/demo/data";
import { ageFrom, formatDate, initials } from "@/lib/format";

export const metadata: Metadata = { title: "Pacientes" };

export default function PacientesPage() {
  const { patients, today } = getDemoData();
  const label = new Map(CRM_STAGES.map((s) => [s.key, s.label]));
  const rows = patients.map((p) => ({
    id: p.id,
    name: `${p.firstName} ${p.lastName}`,
    initials: initials(p.firstName, p.lastName),
    doc: `${p.docType} ${p.docNumber}`,
    phone: p.phone,
    age: ageFrom(p.birthDate, today),
    city: p.city,
    source: p.source,
    stage: label.get(p.crmStage) ?? p.crmStage,
    stageKey: p.crmStage,
    firstVisit: formatDate(p.firstVisit, { day: "2-digit", month: "short", year: "numeric" }),
    firstVisitTs: p.firstVisit.getTime(),
  }));

  return (
    <ModuleOverview href="/pacientes">
      <PatientTable rows={rows} stages={CRM_STAGES} />
    </ModuleOverview>
  );
}
