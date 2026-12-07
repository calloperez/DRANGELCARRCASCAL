import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { APPOINTMENT_TYPES, CRM_STAGES, getDemoData } from "@/lib/demo/data";
import type { PatientExtras, PatientInfo } from "@/lib/patient";
import { PatientView } from "@/components/patient/PatientView";

type Props = { params: Promise<{ id: string }> };

const MALE = new Set(["Andrés", "Felipe", "Santiago", "Sebastián", "Julián"]);
const ymd = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Bogota" });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = getDemoData().patients.find((x) => x.id === id);
  return { title: p ? `${p.firstName} ${p.lastName}` : "Expediente" };
}

export default async function PatientPage({ params }: Props) {
  const { id } = await params;
  // Pacientes creados en este dispositivo: el expediente se carga en el navegador
  if (id.startsWith("l-")) return <PatientView id={id} />;

  const data = getDemoData();
  const p = data.patients.find((x) => x.id === id);
  if (!p) notFound();

  const patient: PatientInfo = {
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    docType: p.docType,
    docNumber: p.docNumber,
    birthDate: ymd(p.birthDate),
    sex: MALE.has(p.firstName) ? "M" : "F",
    phone: p.phone,
    whatsapp: p.phone,
    email: p.email,
    city: p.city,
    source: p.source,
    firstVisit: ymd(p.firstVisit),
    stageLabel: CRM_STAGES.find((s) => s.key === p.crmStage)?.label,
    demo: true,
  };
  const budgets = data.budgets.filter((b) => b.patientId === id);
  const extras: PatientExtras = {
    appointments: data.appointments
      .filter((a) => a.patientId === id)
      .map((a) => ({ id: a.id, start: a.start.toISOString(), type: APPOINTMENT_TYPES[a.type].label, status: a.status })),
    surgeries: data.surgeries
      .filter((s) => s.patientId === id)
      .map((s) => ({ id: s.id, date: s.date.toISOString(), procedures: s.procedures, center: s.center.replace(" (demo)", ""), status: s.status })),
    budgets: budgets.map((b) => ({ id: b.id, procedures: b.procedures, total: b.total, status: b.status, sentAt: b.sentAt.toISOString() })),
    payments: data.payments.filter((x) => x.patientId === id && x.date <= new Date()).map((x) => ({ id: x.id, date: x.date.toISOString(), amount: x.amount })),
    followups: data.followups
      .filter((f) => f.patientId === id)
      .map((f) => ({ id: f.id, label: f.label, due: f.due.toISOString(), done: f.done, flagNote: f.flagNote })),
  };
  return <PatientView id={id} demoPatient={patient} extras={extras} />;
}
