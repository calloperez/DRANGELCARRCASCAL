import { AppShell } from "@/components/layout/AppShell";
import type { ShellAlert } from "@/components/layout/AlertsMenu";
import { getDemoData } from "@/lib/demo/data";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // Fase 2: aquí se valida la sesión de Supabase y la membresía del usuario en la clínica.
  const { patients, followups, today } = getDemoData();
  const byId = new Map(patients.map((p) => [p.id, p]));
  const name = (id: string) => {
    const p = byId.get(id);
    return p ? `${p.firstName} ${p.lastName}` : "Paciente";
  };

  const searchable = patients.map((p) => ({
    id: p.id,
    name: `${p.firstName} ${p.lastName}`,
    doc: `${p.docType} ${p.docNumber}`,
    phone: p.phone,
  }));

  const alerts: ShellAlert[] = [
    ...followups
      .filter((f) => f.flaggedByProfessional && !f.done)
      .map((f) => ({ id: f.id, patientId: f.patientId, name: name(f.patientId), text: `${f.label}: ${f.flagNote ?? "marcado para revisión"}`, kind: "flag" as const })),
    ...followups
      .filter((f) => !f.done && !f.flaggedByProfessional && f.due < today)
      .map((f) => ({ id: f.id, patientId: f.patientId, name: name(f.patientId), text: `Control ${f.label} vencido desde el ${formatDate(f.due)}`, kind: "overdue" as const })),
  ];

  return (
    <AppShell patients={searchable} alerts={alerts}>
      {children}
    </AppShell>
  );
}
