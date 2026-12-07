/**
 * DATOS SINTÉTICOS DE DEMOSTRACIÓN
 * Todos los pacientes son ficticios, generados con una semilla fija.
 * No usar nunca datos reales de pacientes en demos o pruebas.
 * En la Fase 2-3 este módulo se reemplaza por consultas a Supabase.
 */

export type DocType = "CC" | "CE" | "PA" | "TI";

export type CrmStage =
  | "nuevo"
  | "primera_pendiente"
  | "consulta_realizada"
  | "presupuesto_enviado"
  | "en_evaluacion"
  | "cirugia_confirmada"
  | "cirugia_realizada"
  | "seguimiento"
  | "inactivo";

export const CRM_STAGES: { key: CrmStage; label: string }[] = [
  { key: "nuevo", label: "Nuevo interesado" },
  { key: "primera_pendiente", label: "Primera consulta pendiente" },
  { key: "consulta_realizada", label: "Consulta realizada" },
  { key: "presupuesto_enviado", label: "Presupuesto enviado" },
  { key: "en_evaluacion", label: "En evaluación" },
  { key: "cirugia_confirmada", label: "Cirugía confirmada" },
  { key: "cirugia_realizada", label: "Cirugía realizada" },
  { key: "seguimiento", label: "Seguimiento" },
  { key: "inactivo", label: "Paciente inactivo" },
];

export type Patient = {
  id: string;
  firstName: string;
  lastName: string;
  docType: DocType;
  docNumber: string;
  birthDate: Date;
  phone: string;
  email: string;
  city: string;
  source: string;
  firstVisit: Date;
  crmStage: CrmStage;
};

export type AppointmentType =
  | "primera_consulta"
  | "seguimiento"
  | "prequirurgica"
  | "cirugia"
  | "control_postop"
  | "virtual";

export const APPOINTMENT_TYPES: Record<AppointmentType, { label: string; color: string }> = {
  primera_consulta: { label: "Primera consulta", color: "#b8924a" },
  seguimiento: { label: "Consulta de seguimiento", color: "#8d97aa" },
  prequirurgica: { label: "Valoración prequirúrgica", color: "#6f8fc4" },
  cirugia: { label: "Cirugía", color: "#c0626f" },
  control_postop: { label: "Control postoperatorio", color: "#4fae86" },
  virtual: { label: "Consulta virtual", color: "#8b7fc7" },
};

export type AppointmentStatus = "confirmada" | "pendiente" | "atendida" | "inasistencia" | "cancelada";

export type Appointment = {
  id: string;
  patientId: string;
  type: AppointmentType;
  start: Date;
  durationMin: number;
  status: AppointmentStatus;
};

export const PROCEDURES = [
  "Rinoplastia",
  "Blefaroplastia",
  "Mamoplastia de aumento",
  "Mamoplastia reductora",
  "Mastopexia",
  "Abdominoplastia",
  "Liposucción",
  "Lipoescultura",
  "Lifting facial",
  "Otoplastia",
] as const;
export type Procedure = (typeof PROCEDURES)[number];

export type Surgery = {
  id: string;
  patientId: string;
  procedures: Procedure[];
  date: Date;
  center: string;
  status: "programada" | "preparacion_completa" | "realizada" | "cancelada";
  checklistDone: number;
  checklistTotal: number;
};

export type FollowupVisit = {
  id: string;
  surgeryId: string;
  patientId: string;
  label: string;
  due: Date;
  done: boolean;
  /** Marcado manualmente por el profesional: requiere evaluación. Nunca automático. */
  flaggedByProfessional: boolean;
  flagNote?: string;
};

export type Budget = {
  id: string;
  patientId: string;
  procedures: Procedure[];
  total: number;
  status: "borrador" | "enviado" | "aceptado" | "rechazado";
  sentAt: Date;
};

export type Payment = { id: string; budgetId: string; patientId: string; amount: number; date: Date };

export type DemoData = {
  today: Date;
  patients: Patient[];
  appointments: Appointment[];
  surgeries: Surgery[];
  followups: FollowupVisit[];
  budgets: Budget[];
  payments: Payment[];
};

/* ---------- generador determinista ---------- */

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Valentina", "Daniela", "Camila", "Mariana", "Laura", "Sofía", "Andrea", "Paola", "Natalia", "Juliana", "Carolina", "Isabella", "Luisa", "Diana", "María José", "Alejandra", "Gabriela", "Melissa", "Sara", "Tatiana", "Andrés", "Felipe", "Santiago", "Sebastián", "Julián"];
const LAST = ["Ríos", "Mejía", "Ospina", "Quintero", "Barrios", "Arrieta", "Peñaloza", "Mendoza", "Zuleta", "Fragozo", "Daza", "Molina", "Cuello", "Pumarejo", "Romero", "Villazón", "Araújo", "Gutiérrez", "Maestre", "Oñate", "Baute", "Lacouture"];
const CITIES = ["Valledupar", "Valledupar", "Valledupar", "Barranquilla", "Santa Marta", "Riohacha", "Bogotá", "Aguachica"];
const SOURCES = ["Instagram", "Instagram", "Recomendación", "Recomendación", "Google", "Facebook", "Página web", "Otro médico"];
const CENTERS = ["Clínica Alta Complejidad (demo)", "Centro Quirúrgico Norte (demo)"];
const FOLLOWUP_DAYS: [number, string][] = [
  [1, "Día 1"], [3, "Día 3"], [7, "Día 7"], [15, "Día 15"], [30, "Día 30"],
  [60, "Día 60"], [90, "Día 90"], [182, "Mes 6"], [365, "Mes 12"],
];

const PRICE: Record<Procedure, number> = {
  Rinoplastia: 14_000_000,
  Blefaroplastia: 8_500_000,
  "Mamoplastia de aumento": 16_500_000,
  "Mamoplastia reductora": 15_000_000,
  Mastopexia: 15_500_000,
  Abdominoplastia: 17_000_000,
  "Liposucción": 12_000_000,
  Lipoescultura: 18_000_000,
  "Lifting facial": 22_000_000,
  Otoplastia: 7_500_000,
};

const DAY = 86_400_000;

/** Fecha "hoy" a medianoche en Colombia (UTC-5, sin horario de verano). */
export function bogotaToday(now = new Date()): Date {
  const local = new Date(now.getTime() - 5 * 3_600_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 5));
}

const at = (day: Date, offsetDays: number, hour = 0, minute = 0) =>
  new Date(day.getTime() + offsetDays * DAY + hour * 3_600_000 + minute * 60_000);

let cache: { key: number; data: DemoData } | null = null;

export function getDemoData(now = new Date()): DemoData {
  const today = bogotaToday(now);
  if (cache && cache.key === today.getTime()) return cache.data;

  const rnd = mulberry32(20261207);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rnd() * arr.length)];
  const int = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;

  const patients: Patient[] = [];
  const appointments: Appointment[] = [];
  const surgeries: Surgery[] = [];
  const followups: FollowupVisit[] = [];
  const budgets: Budget[] = [];
  const payments: Payment[] = [];

  const N = 148;
  for (let i = 0; i < N; i++) {
    const firstName = pick(FIRST);
    const lastName = `${pick(LAST)} ${pick(LAST)}`;
    const firstVisitOffset = -int(0, 420);
    const firstVisit = at(today, firstVisitOffset, 0);
    const id = `p${String(i + 1).padStart(3, "0")}`;
    const user = `${firstName}.${lastName.split(" ")[0]}`.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s/g, "").toLowerCase();

    // Etapa CRM coherente con la antigüedad
    const r = rnd();
    let crmStage: CrmStage;
    if (firstVisitOffset > -25) crmStage = r < 0.5 ? "nuevo" : "primera_pendiente";
    else if (r < 0.14) crmStage = "consulta_realizada";
    else if (r < 0.3) crmStage = "presupuesto_enviado";
    else if (r < 0.4) crmStage = "en_evaluacion";
    else if (r < 0.48) crmStage = "cirugia_confirmada";
    else if (r < 0.8) crmStage = "seguimiento";
    else if (r < 0.88) crmStage = "cirugia_realizada";
    else crmStage = "inactivo";

    patients.push({
      id,
      firstName,
      lastName,
      docType: rnd() < 0.93 ? "CC" : "CE",
      docNumber: String(int(10_000_000, 1_150_000_000)),
      birthDate: new Date(Date.UTC(int(1970, 2004), int(0, 11), int(1, 28))),
      phone: `+57 3${int(0, 2)}${int(0, 9)} ${int(100, 999)} ${int(1000, 9999)}`,
      email: `${user}@correo-demo.co`,
      city: pick(CITIES),
      source: pick(SOURCES),
      firstVisit,
      crmStage,
    });

    const procs: Procedure[] = [pick(PROCEDURES)];
    if (rnd() < 0.3) {
      const extra = pick(PROCEDURES);
      if (!procs.includes(extra)) procs.push(extra);
    }

    // Presupuesto para quien ya pasó la primera consulta
    if (!["nuevo", "primera_pendiente", "consulta_realizada"].includes(crmStage)) {
      const sentOffset = Math.min(-1, firstVisitOffset + int(3, 20));
      const total = procs.reduce((s, x) => s + PRICE[x], 0) * (rnd() < 0.2 ? 0.9 : 1);
      const accepted = ["cirugia_confirmada", "cirugia_realizada", "seguimiento", "inactivo"].includes(crmStage);
      const budget: Budget = {
        id: `b${i}`,
        patientId: id,
        procedures: procs,
        total: Math.round(total / 50_000) * 50_000,
        status: accepted ? "aceptado" : crmStage === "en_evaluacion" || crmStage === "presupuesto_enviado" ? "enviado" : "rechazado",
        sentAt: at(today, sentOffset, 10),
      };
      budgets.push(budget);

      if (accepted) {
        const surgeryOffset =
          crmStage === "cirugia_confirmada" ? int(1, 45) : Math.min(-1, sentOffset + int(10, 60));
        const surgeryDate = at(today, surgeryOffset, 7, 30);
        const realized = surgeryOffset < 0;
        const checklistTotal = 12;
        surgeries.push({
          id: `s${i}`,
          patientId: id,
          procedures: procs,
          date: surgeryDate,
          center: pick(CENTERS),
          status: realized ? "realizada" : surgeryOffset < 7 ? "preparacion_completa" : "programada",
          checklistDone: realized ? checklistTotal : surgeryOffset < 7 ? checklistTotal : int(3, 10),
          checklistTotal,
        });

        // Pagos: anticipo 50 %, saldo antes de cirugía
        payments.push({ id: `pay${i}a`, budgetId: budget.id, patientId: id, amount: budget.total * 0.5, date: at(today, sentOffset + int(1, 6), 11) });
        if (realized || rnd() < 0.4) {
          const payOffset = Math.min(0, surgeryOffset - int(1, 5));
          if (rnd() < 0.85) payments.push({ id: `pay${i}b`, budgetId: budget.id, patientId: id, amount: budget.total * 0.5, date: at(today, payOffset, 15) });
          else payments.push({ id: `pay${i}b`, budgetId: budget.id, patientId: id, amount: budget.total * 0.25, date: at(today, payOffset, 15) });
        }

        if (realized && crmStage !== "inactivo") {
          for (const [d, label] of FOLLOWUP_DAYS) {
            const dueOffset = surgeryOffset + d;
            if (dueOffset > 60) break;
            const isPast = dueOffset < 0;
            // Controles antiguos se dan por realizados; solo los recientes pueden quedar pendientes
            const done = isPast && (dueOffset < -30 || rnd() < 0.85);
            const flagged = !done && dueOffset >= -20 && dueOffset <= 0 && rnd() < 0.12;
            followups.push({
              id: `f${i}-${d}`,
              surgeryId: `s${i}`,
              patientId: id,
              label,
              due: at(today, dueOffset, 9),
              done,
              flaggedByProfessional: flagged,
              flagNote: flagged ? "Revisar herida — marcado en el último control" : undefined,
            });
            if (dueOffset >= -1 && dueOffset <= 21) {
              appointments.push({
                id: `a-f${i}-${d}`,
                patientId: id,
                type: "control_postop",
                start: at(today, dueOffset, int(8, 17), pick([0, 30])),
                durationMin: 20,
                status: dueOffset < 0 ? (done ? "atendida" : "inasistencia") : rnd() < 0.7 ? "confirmada" : "pendiente",
              });
            }
          }
        }
      }
    }

    // Consultas históricas y futuras
    const visits = int(1, 3);
    for (let v = 0; v < visits; v++) {
      const off = v === 0 ? firstVisitOffset : int(firstVisitOffset, 20);
      const type: AppointmentType =
        v === 0 ? (rnd() < 0.15 ? "virtual" : "primera_consulta") : pick(["seguimiento", "prequirurgica", "virtual"] as const);
      appointments.push({
        id: `a${i}-${v}`,
        patientId: id,
        type,
        start: at(today, off, int(8, 17), pick([0, 20, 40])),
        durationMin: type === "primera_consulta" ? 40 : 20,
        status: off < 0 ? (rnd() < 0.9 ? "atendida" : "inasistencia") : rnd() < 0.65 ? "confirmada" : "pendiente",
      });
    }
  }

  // Agenda de hoy: se reemplaza por una jornada realista y fija (un solo cirujano)
  const tomorrowTs = today.getTime() + DAY;
  for (let i = appointments.length - 1; i >= 0; i--) {
    const t = appointments[i].start.getTime();
    if (t >= today.getTime() && t < tomorrowTs) appointments.splice(i, 1);
  }
  const todaySlots: [number, number, AppointmentType][] = [
    [8, 0, "primera_consulta"], [8, 40, "control_postop"], [9, 0, "control_postop"], [9, 20, "prequirurgica"],
    [10, 0, "seguimiento"], [10, 20, "control_postop"], [11, 0, "primera_consulta"], [14, 0, "virtual"],
    [14, 40, "control_postop"], [15, 0, "control_postop"], [15, 20, "primera_consulta"], [16, 0, "prequirurgica"],
    [16, 20, "seguimiento"], [17, 0, "control_postop"],
  ];
  todaySlots.forEach(([h, m, type], k) => {
    appointments.push({
      id: `hoy${k}`,
      patientId: patients[(k * 17 + 5) % N].id,
      type,
      start: at(today, 0, h, m),
      durationMin: type === "primera_consulta" ? 40 : 20,
      status: k % 4 === 3 ? "pendiente" : "confirmada",
    });
  });

  appointments.sort((a, b) => a.start.getTime() - b.start.getTime());
  surgeries.sort((a, b) => a.date.getTime() - b.date.getTime());

  const data = { today, patients, appointments, surgeries, followups, budgets, payments };
  cache = { key: today.getTime(), data };
  return data;
}
