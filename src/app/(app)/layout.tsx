import { AppShell } from "@/components/layout/AppShell";
import { getDemoData } from "@/lib/demo/data";

export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // Fase 2: aquí se valida la sesión de Supabase y la membresía del usuario en la clínica.
  const { patients } = getDemoData();
  const searchable = patients.map((p) => ({
    id: p.id,
    name: `${p.firstName} ${p.lastName}`,
    doc: `${p.docType} ${p.docNumber}`,
    phone: p.phone,
  }));
  return <AppShell patients={searchable}>{children}</AppShell>;
}
