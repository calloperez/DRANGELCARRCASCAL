"use client";

import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import clsx from "clsx";
import { ArrowLeft, CalendarCheck2, Check, ChevronLeft, ChevronRight, Clock, Loader2, MapPin, Video } from "lucide-react";
import { BOOKING_TYPES, loadBookings, saveBookings, type BookingRequest, type BookingType, type DaySlots } from "@/lib/booking";

const TZ = "America/Bogota";
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ });
const fmtDay = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleDateString("es-CO", { ...o, timeZone: TZ });

const PROCEDURES = ["Rinoplastia", "Blefaroplastia", "Mamoplastia", "Mastopexia", "Abdominoplastia", "Liposucción / lipoescultura", "Lifting facial", "Otoplastia", "Aún no lo sé"];

const schema = z.object({
  firstName: z.string().trim().min(2, "Escriba su nombre"),
  lastName: z.string().trim().min(2, "Escriba su apellido"),
  docType: z.enum(["CC", "CE", "PA", "TI"]),
  docNumber: z.string().trim().regex(/^[A-Za-z0-9]{5,15}$/, "Documento no válido"),
  phone: z.string().trim().regex(/^\+?[\d\s]{10,16}$/, "Celular no válido (10 dígitos)"),
  email: z.string().trim().email("Correo no válido"),
  procedureInterest: z.string().optional(),
  notes: z.string().max(500, "Máximo 500 caracteres").optional(),
  consent: z.literal(true, { error: "Debe autorizar el tratamiento de datos para continuar" }),
});
type FormErrors = Partial<Record<keyof z.infer<typeof schema>, string>>;

const STEP_LABELS = ["Consulta", "Fecha y hora", "Sus datos"];

export function BookingWizard({ days }: { days: DaySlots[] }) {
  const [step, setStep] = useState(0);
  const [type, setType] = useState<BookingType | null>(null);
  const [dayIdx, setDayIdx] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<BookingRequest | null>(null);
  const [taken, setTaken] = useState<Set<string>>(new Set());

  useEffect(() => {
    const list = loadBookings().filter((b) => b.status !== "rechazada");
    const t = new Set<string>();
    list.forEach((b) => {
      const minutes = BOOKING_TYPES.find((x) => x.key === b.type)?.minutes ?? 20;
      for (let m = 0; m < minutes; m += 20) t.add(new Date(new Date(b.start).getTime() + m * 60_000).toISOString());
    });
    setTaken(t);
  }, [done]);

  const minutes = BOOKING_TYPES.find((t) => t.key === type)?.minutes ?? 20;

  // Un turno de 40 min necesita dos bloques de 20 consecutivos libres
  const freeDays = useMemo(
    () =>
      days.map((d) => {
        const set = new Set(d.slots.filter((s) => !taken.has(s)));
        const ok = [...set].filter((s) => {
          for (let m = 20; m < minutes; m += 20) if (!set.has(new Date(new Date(s).getTime() + m * 60_000).toISOString())) return false;
          return true;
        });
        return { date: d.date, slots: ok };
      }),
    [days, taken, minutes],
  );

  useEffect(() => {
    if (step === 1 && freeDays[dayIdx]?.slots.length === 0) {
      const first = freeDays.findIndex((d) => d.slots.length > 0);
      if (first >= 0) setDayIdx(first);
    }
  }, [step, freeDays, dayIdx]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!type || !slot) return;
    const f = new FormData(e.currentTarget);
    const parsed = schema.safeParse({
      firstName: f.get("firstName"),
      lastName: f.get("lastName"),
      docType: f.get("docType"),
      docNumber: f.get("docNumber"),
      phone: f.get("phone"),
      email: f.get("email"),
      procedureInterest: f.get("procedureInterest") || undefined,
      notes: f.get("notes") || undefined,
      consent: f.get("consent") === "on",
    });
    if (!parsed.success) {
      const errs: FormErrors = {};
      parsed.error.issues.forEach((i) => (errs[i.path[0] as keyof FormErrors] ??= i.message));
      setErrors(errs);
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setErrors({});
    setSending(true);
    await new Promise((r) => setTimeout(r, 700));
    // Si alguien tomó el horario mientras completaba el formulario
    if (loadBookings().some((b) => b.start === slot && b.status !== "rechazada")) {
      setSending(false);
      setSlot(null);
      setStep(1);
      setErrors({ notes: "Ese horario acaba de ser reservado. Elija otro, por favor." });
      return;
    }
    const { consent: _c, ...data } = parsed.data;
    void _c;
    const req: BookingRequest = {
      id: crypto.randomUUID(),
      type,
      start: slot,
      ...data,
      status: "pendiente",
      createdAt: new Date().toISOString(),
    };
    saveBookings([...loadBookings(), req]);
    setSending(false);
    setDone(req);
  }

  if (done) {
    const t = BOOKING_TYPES.find((x) => x.key === done.type)!;
    return (
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-gold-500/15 text-gold-300 ring-1 ring-gold-500/40">
          <CalendarCheck2 className="size-7" strokeWidth={1.5} />
        </span>
        <h2 className="mt-5 font-serif text-[32px] font-semibold leading-tight text-ink">Solicitud recibida</h2>
        <p className="mx-auto mt-2 max-w-sm text-[14.5px] text-stone">
          Gracias, {done.firstName}. El consultorio confirmará su cita por WhatsApp al {done.phone} en horario hábil.
        </p>
        <dl className="mx-auto mt-7 max-w-sm divide-y divide-line rounded-2xl border border-line bg-surface/70 text-left text-[14px]">
          <div className="flex justify-between gap-4 px-5 py-3"><dt className="text-stone">Consulta</dt><dd className="text-right font-medium text-ink">{t.label}</dd></div>
          <div className="flex justify-between gap-4 px-5 py-3"><dt className="text-stone">Fecha</dt><dd className="text-right font-medium text-ink first-letter:uppercase">{fmtDay(done.start, { weekday: "long", day: "numeric", month: "long" })}</dd></div>
          <div className="flex justify-between gap-4 px-5 py-3"><dt className="text-stone">Hora</dt><dd className="text-right font-medium text-ink">{fmtTime(done.start)} · {t.minutes} min</dd></div>
          <div className="flex justify-between gap-4 px-5 py-3"><dt className="text-stone">Modalidad</dt><dd className="text-right font-medium text-ink">{done.type === "virtual" ? "Videollamada" : "Presencial · Valledupar"}</dd></div>
        </dl>
        <button
          onClick={() => { setDone(null); setStep(0); setType(null); setSlot(null); }}
          className="mt-7 text-[13.5px] font-medium text-gold-300 hover:underline"
        >
          Solicitar otra cita
        </button>
      </div>
    );
  }

  const input = (err?: string) =>
    clsx("mt-1.5 h-12 w-full rounded-xl border bg-surface/80 px-3.5 text-[16px] text-ink placeholder:text-stone/70 focus:border-gold-500 focus:outline-none", err ? "border-danger" : "border-line");

  return (
    <div>
      {/* Pasos */}
      <ol className="mb-8 flex items-center gap-2" aria-label="Pasos">
        {STEP_LABELS.map((l, i) => (
          <li key={l} className="flex flex-1 items-center gap-2">
            <span
              className={clsx(
                "grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-semibold",
                i < step ? "bg-gold-500 text-navy-950" : i === step ? "bg-gold-500/15 text-gold-300 ring-1 ring-gold-500/60" : "bg-white/5 text-stone",
              )}
              aria-current={i === step ? "step" : undefined}
            >
              {i < step ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span className={clsx("hidden text-[13px] sm:inline", i === step ? "text-ink" : "text-stone")}>{l}</span>
            {i < STEP_LABELS.length - 1 && <span className="h-px flex-1 bg-line" />}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <section>
          <h2 className="font-serif text-[28px] font-semibold text-ink">¿Qué tipo de consulta necesita?</h2>
          <div className="mt-5 grid gap-3">
            {BOOKING_TYPES.map((t) => (
              <button
                key={t.key}
                onClick={() => { setType(t.key); setSlot(null); setStep(1); }}
                className={clsx(
                  "group flex items-start gap-4 rounded-2xl border bg-surface/70 p-4 text-left transition hover:border-gold-500/60 hover:bg-surface",
                  type === t.key ? "border-gold-500" : "border-line",
                )}
              >
                <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-gold-500/10 text-gold-300">
                  {t.key === "virtual" ? <Video className="size-[18px]" strokeWidth={1.6} /> : <MapPin className="size-[18px]" strokeWidth={1.6} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-[15.5px] font-semibold text-ink">{t.label}</span>
                    <span className="inline-flex items-center gap-1 text-[12.5px] text-stone"><Clock className="size-3.5" /> {t.minutes} min</span>
                  </span>
                  <span className="mt-1 block text-[13.5px] leading-snug text-stone">{t.description}</span>
                </span>
                <ChevronRight className="mt-2.5 size-5 shrink-0 text-stone transition group-hover:translate-x-0.5 group-hover:text-gold-300" />
              </button>
            ))}
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="min-w-0">
          <button onClick={() => setStep(0)} className="mb-4 inline-flex items-center gap-1 text-[13px] text-stone hover:text-ink">
            <ArrowLeft className="size-4" /> Cambiar tipo de consulta
          </button>
          <h2 className="font-serif text-[28px] font-semibold text-ink">Elija día y hora</h2>
          <p className="mt-1 text-[13.5px] text-stone">{BOOKING_TYPES.find((t) => t.key === type)?.label} · {minutes} min · hora de Colombia</p>

          <div className="relative mt-5">
            <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2 [scrollbar-width:none]" role="listbox" aria-label="Días disponibles">
              {freeDays.map((d, i) => {
                const empty = d.slots.length === 0;
                const sel = i === dayIdx;
                return (
                  <button
                    key={d.date}
                    role="option"
                    aria-selected={sel}
                    disabled={empty}
                    onClick={() => { setDayIdx(i); setSlot(null); }}
                    className={clsx(
                      "flex w-[68px] shrink-0 snap-start flex-col items-center rounded-2xl border py-2.5 transition",
                      sel ? "border-gold-500 bg-gold-500/15" : "border-line bg-surface/70 hover:border-gold-500/50",
                      empty && "cursor-not-allowed opacity-35 hover:border-line",
                    )}
                  >
                    <span className="text-[11.5px] capitalize text-stone">{fmtDay(d.date, { weekday: "short" }).replace(".", "")}</span>
                    <span className={clsx("text-[22px] font-semibold leading-tight", sel ? "text-gold-300" : "text-ink")}>{fmtDay(d.date, { day: "numeric" })}</span>
                    <span className="text-[11px] capitalize text-stone">{fmtDay(d.date, { month: "short" }).replace(".", "")}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {freeDays[dayIdx] && (
            <div className="mt-5">
              <p className="text-[13.5px] text-graphite first-letter:uppercase">{fmtDay(freeDays[dayIdx].date, { weekday: "long", day: "numeric", month: "long" })}</p>
              {freeDays[dayIdx].slots.length === 0 ? (
                <p className="mt-3 text-[13.5px] text-stone">No quedan horarios este día. Pruebe con otro.</p>
              ) : (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {freeDays[dayIdx].slots.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSlot(s)}
                      aria-pressed={slot === s}
                      className={clsx(
                        "tabular h-11 rounded-xl border text-[14px] font-medium transition",
                        slot === s ? "border-gold-500 bg-gold-500 text-navy-950" : "border-line bg-surface/70 text-ink hover:border-gold-500/60",
                      )}
                    >
                      {fmtTime(s)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {errors.notes && step === 1 && <p role="alert" className="mt-4 text-[13px] text-danger">{errors.notes}</p>}

          <div className="mt-7 flex justify-end">
            <button
              disabled={!slot}
              onClick={() => { setErrors({}); setStep(2); }}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-gold-500 px-6 text-[15px] font-semibold text-navy-950 transition hover:bg-gold-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Continuar <ChevronRight className="size-4" />
            </button>
          </div>
        </section>
      )}

      {step === 2 && slot && (
        <section>
          <button onClick={() => setStep(1)} className="mb-4 inline-flex items-center gap-1 text-[13px] text-stone hover:text-ink">
            <ChevronLeft className="size-4" /> Cambiar horario
          </button>
          <h2 className="font-serif text-[28px] font-semibold text-ink">Sus datos</h2>
          <p className="mt-1 text-[13.5px] text-stone first-letter:uppercase">
            {BOOKING_TYPES.find((t) => t.key === type)?.label} · {fmtDay(slot, { weekday: "long", day: "numeric", month: "long" })} · {fmtTime(slot)}
          </p>

          <form onSubmit={submit} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Nombres" error={errors.firstName}><input name="firstName" autoComplete="given-name" className={input(errors.firstName)} aria-invalid={!!errors.firstName} /></Field>
            <Field label="Apellidos" error={errors.lastName}><input name="lastName" autoComplete="family-name" className={input(errors.lastName)} aria-invalid={!!errors.lastName} /></Field>
            <Field label="Documento de identidad" error={errors.docNumber}>
              <div className="flex gap-2">
                <select name="docType" defaultValue="CC" className={clsx(input().replace("w-full", ""), "w-[92px] shrink-0")} aria-label="Tipo de documento">
                  <option value="CC">CC</option><option value="CE">CE</option><option value="PA">PA</option><option value="TI">TI</option>
                </select>
                <input name="docNumber" inputMode="numeric" className={clsx(input(errors.docNumber), "min-w-0 flex-1")} aria-invalid={!!errors.docNumber} />
              </div>
            </Field>
            <Field label="Celular / WhatsApp" error={errors.phone}><input name="phone" type="tel" inputMode="tel" placeholder="300 123 4567" autoComplete="tel" className={input(errors.phone)} aria-invalid={!!errors.phone} /></Field>
            <Field label="Correo electrónico" error={errors.email} wide><input name="email" type="email" autoComplete="email" className={input(errors.email)} aria-invalid={!!errors.email} /></Field>
            {(type === "primera_consulta" || type === "virtual") && (
              <Field label="Procedimiento de interés (opcional)" wide>
                <select name="procedureInterest" defaultValue="" className={input()}>
                  <option value="">Seleccione…</option>
                  {PROCEDURES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </Field>
            )}
            <Field label="Comentario para el consultorio (opcional)" error={errors.notes} wide>
              <textarea name="notes" rows={3} className={clsx(input(errors.notes), "h-auto py-3")} />
            </Field>

            <label className="flex gap-3 text-[13px] leading-snug text-stone sm:col-span-2">
              <input name="consent" type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#b8924a]" aria-invalid={!!errors.consent} />
              <span>
                Autorizo al consultorio del Dr. Ángel Carrascal a tratar mis datos personales para gestionar esta cita y contactarme por WhatsApp,
                llamada o correo, conforme a la Ley 1581 de 2012 y su política de tratamiento de datos.
                {errors.consent && <span className="mt-1 block text-danger">{errors.consent}</span>}
              </span>
            </label>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={sending}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gold-500 text-[15px] font-semibold text-navy-950 transition hover:bg-gold-300 disabled:opacity-60"
              >
                {sending && <Loader2 className="size-4 animate-spin" />}
                {sending ? "Enviando solicitud…" : "Solicitar cita"}
              </button>
              <p className="mt-3 text-center text-[12px] text-stone">La cita queda reservada cuando el consultorio la confirma.</p>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}

function Field({ label, error, wide, children }: { label: string; error?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={clsx("block text-[13.5px] font-medium text-graphite", wide && "sm:col-span-2")}>
      {label}
      {children}
      {error && <span className="mt-1 block text-[12.5px] font-normal text-danger">{error}</span>}
    </label>
  );
}
