import type { Metadata } from "next";
import Link from "next/link";
import { UserPlus } from "lucide-react";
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
    <ModuleOverview
      href="/pacientes"
      actions={
        <Link href="/pacientes/nuevo" className="inline-flex h-10 items-center gap-2 rounded-lg bg-gold-500 px-4 text-[13.5px] font-semibold text-navy-950 hover:bg-gold-300">
          <UserPlus className="size-4" /> Nuevo paciente
        </Link>
      }
    >
      <PatientTable rows={rows} stages={CRM_STAGES} />
    </ModuleOverview>
  );
}
