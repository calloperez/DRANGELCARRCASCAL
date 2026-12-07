const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const copCompact = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  notation: "compact",
  maximumFractionDigits: 1,
});

export const formatCOP = (n: number) => cop.format(n);
export const formatCOPCompact = (n: number) => copCompact.format(n);
export const formatInt = (n: number) => new Intl.NumberFormat("es-CO").format(n);

export const formatTime = (d: Date) =>
  d.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Bogota" });

export const formatDate = (d: Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) =>
  d.toLocaleDateString("es-CO", { ...opts, timeZone: "America/Bogota" });

export const formatLongDate = (d: Date) =>
  d.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" });

/** Edad calculada desde la fecha de nacimiento (nunca se guarda). */
export function ageFrom(birth: Date, ref = new Date()) {
  let age = ref.getFullYear() - birth.getFullYear();
  const m = ref.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < birth.getDate())) age--;
  return age;
}

export const initials = (first: string, last: string) =>
  `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();

/** Normaliza texto para búsqueda: sin tildes, minúsculas, sin signos. */
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
