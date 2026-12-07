/** Datos del paciente tal como los usan las pantallas del expediente. */
export type PatientInfo = {
  id: string;
  firstName: string;
  lastName: string;
  docType: string;
  docNumber: string;
  birthDate: string; // YYYY-MM-DD
  sex?: "F" | "M";
  phone: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  city?: string;
  occupation?: string;
  eps?: string;
  emergencyName?: string;
  emergencyRelation?: string;
  emergencyPhone?: string;
  source?: string;
  firstVisit: string; // YYYY-MM-DD
  stageLabel?: string;
  demo: boolean;
};

/** Historial administrativo que hoy proviene de la agenda de demostración. */
export type PatientExtras = {
  appointments: { id: string; start: string; type: string; status: string }[];
  surgeries: { id: string; date: string; procedures: string[]; center: string; status: string }[];
  budgets: { id: string; procedures: string[]; total: number; status: string; sentAt: string }[];
  payments: { id: string; date: string; amount: number }[];
  followups: { id: string; label: string; due: string; done: boolean; flagNote?: string }[];
};

export const fullName = (p: Pick<PatientInfo, "firstName" | "lastName">) => `${p.firstName} ${p.lastName}`;

export function ageOf(birthDate: string, ref = new Date()) {
  const b = new Date(birthDate + "T12:00:00");
  let a = ref.getFullYear() - b.getFullYear();
  const m = ref.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < b.getDate())) a--;
  return a;
}
