/**
 * Reserva de turnos en línea.
 * Fase con Supabase: las solicitudes se guardan en la tabla `booking_requests`.
 * En la demostración se guardan en el navegador (localStorage).
 */
import { getDemoData, bogotaToday } from "@/lib/demo/data";

export type BookingType = "primera_consulta" | "virtual" | "seguimiento" | "control_postop";

export const BOOKING_TYPES: { key: BookingType; label: string; description: string; minutes: number }[] = [
  { key: "primera_consulta", label: "Primera consulta", description: "Valoración presencial con el Dr. Carrascal para conocer su caso y opciones.", minutes: 40 },
  { key: "virtual", label: "Consulta virtual", description: "Videollamada de orientación inicial, ideal si vive fuera de Valledupar.", minutes: 20 },
  { key: "seguimiento", label: "Consulta de seguimiento", description: "Para pacientes que ya fueron valorados y quieren continuar su plan.", minutes: 20 },
  { key: "control_postop", label: "Control postoperatorio", description: "Para pacientes operados por el Dr. Carrascal que necesitan un control.", minutes: 20 },
];

export type BookingRequest = {
  id: string;
  type: BookingType;
  start: string; // ISO
  firstName: string;
  lastName: string;
  docType: string;
  docNumber: string;
  phone: string;
  email: string;
  procedureInterest?: string;
  notes?: string;
  status: "pendiente" | "confirmada" | "rechazada";
  createdAt: string;
};

export const BOOKINGS_KEY = "psp.bookings.v1";

export function loadBookings(): BookingRequest[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_KEY);
    return raw ? (JSON.parse(raw) as BookingRequest[]) : [];
  } catch {
    return [];
  }
}

export function saveBookings(list: BookingRequest[]) {
  try {
    localStorage.setItem(BOOKINGS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event("psp-bookings"));
  } catch {}
}

/** Horario de atención (hora de Colombia). Sábados solo en la mañana. */
const WEEKDAY_BLOCKS: [number, number][] = [
  [8, 12],
  [14, 18],
];
const SATURDAY_BLOCKS: [number, number][] = [[8, 12]];
const STEP_MIN = 20;
const DAY = 86_400_000;

export type DaySlots = { date: string; slots: string[] };

/**
 * Horarios libres para los próximos días hábiles, descontando citas y cirugías
 * de la agenda. Devuelve fechas ISO; el cliente quita además lo ya reservado.
 */
export function availableSlots(days = 21, now = new Date()): DaySlots[] {
  const { appointments, surgeries } = getDemoData(now);
  const today = bogotaToday(now);
  const busy = appointments
    .filter((a) => a.status !== "cancelada")
    .map((a) => [a.start.getTime(), a.start.getTime() + a.durationMin * 60_000] as const);
  // Las cirugías ocupan la mañana completa del día
  surgeries
    .filter((s) => s.status !== "cancelada")
    .forEach((s) => {
      const d0 = bogotaToday(s.date).getTime();
      busy.push([d0 + 7 * 3_600_000, d0 + 13 * 3_600_000]);
    });

  const out: DaySlots[] = [];
  for (let i = 0; out.length < days && i < days * 2; i++) {
    const d0 = today.getTime() + i * DAY;
    // Día de la semana en Bogotá (today está a medianoche de Bogotá = 05:00 UTC)
    const weekday = new Date(d0 - 5 * 3_600_000).getUTCDay();
    if (weekday === 0) continue;
    const blocks = weekday === 6 ? SATURDAY_BLOCKS : WEEKDAY_BLOCKS;
    const slots: string[] = [];
    for (const [h0, h1] of blocks) {
      for (let m = h0 * 60; m + STEP_MIN <= h1 * 60; m += STEP_MIN) {
        const s = d0 + m * 60_000;
        const e = s + STEP_MIN * 60_000;
        if (s < now.getTime() + 2 * 3_600_000) continue; // mínimo 2 h de anticipación
        if (busy.some(([b0, b1]) => s < b1 && e > b0)) continue;
        slots.push(new Date(s).toISOString());
      }
    }
    out.push({ date: new Date(d0).toISOString(), slots });
  }
  return out;
}
