"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

export type HeroAppointment = {
  id: string;
  patientId: string;
  name: string;
  typeLabel: string;
  color: string;
  /** Hora de inicio en horas decimales desde la medianoche de Bogotá */
  hour: number;
  duration: number;
  time: string;
  done: boolean;
};

const START = 7;
const END = 19;
const pct = (h: number) => ((Math.min(Math.max(h, START), END) - START) / (END - START)) * 100;

/**
 * Cabecera del día: saludo y línea horaria de 7 a 19 h con cada cita.
 * El marcador dorado indica la hora actual en Colombia.
 */
export function DayHero({
  greeting,
  dateLabel,
  dayStartMs,
  appointments,
  summary,
}: {
  greeting: string;
  dateLabel: string;
  dayStartMs: number;
  appointments: HeroAppointment[];
  summary: React.ReactNode;
}) {
  const [nowHour, setNowHour] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNowHour((Date.now() - dayStartMs) / 3_600_000);
    tick();
    const t = window.setInterval(tick, 60_000);
    return () => window.clearInterval(t);
  }, [dayStartMs]);

  const hours = Array.from({ length: END - START + 1 }, (_, i) => START + i);
  const showNow = nowHour !== null && nowHour >= START && nowHour <= END;

  return (
    <section className="relative isolate overflow-hidden rounded-[20px] border border-gold-500/25 bg-gradient-to-br from-[#132744]/90 via-[#0c1a2e]/90 to-[#08111f]/90 px-6 pb-6 pt-7 text-white shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)] backdrop-blur-md md:px-9 md:pt-9">
      {/* Logo del consultorio como fondo de la cabecera */}
      <Image
        src="/brand/hero-art.jpg"
        alt=""
        width={800}
        height={700}
        priority
        className="pointer-events-none absolute right-0 top-3 -z-10 h-[46%] w-auto opacity-40 mix-blend-lighten [mask-image:linear-gradient(to_left,black_55%,transparent)] sm:h-[calc(100%-84px)] sm:opacity-100 md:right-8"
      />
      <div aria-hidden className="absolute inset-0 -z-20 bg-[radial-gradient(80%_120%_at_100%_0%,rgba(184,146,74,0.18),transparent_55%)]" />

      <div className="flex flex-col gap-2 md:max-w-[62%]">
        <p className="text-[13px] text-[#aab3c2] first-letter:uppercase">{dateLabel}</p>
        <h1 className="text-balance font-serif text-[36px] font-semibold leading-[1.05] text-white md:text-[46px]">{greeting}</h1>
        <div className="mt-1 text-[14.5px] leading-relaxed text-[#c9cfda]">{summary}</div>
      </div>

      {/* Línea horaria del día */}
      <div className="mt-8">
        <div className="relative h-[68px]">
          {/* guías por hora */}
          {hours.map((h) => (
            <div key={h} className="absolute inset-y-0" style={{ left: `${pct(h)}%` }}>
              <div className="h-full w-px bg-white/[0.07]" />
            </div>
          ))}
          {/* carril base */}
          <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-white/10 via-white/20 to-white/10" />
          {/* citas */}
          {appointments.map((a, i) => (
            <Link
              key={a.id}
              href={`/pacientes/${a.patientId}`}
              title={`${a.time} · ${a.name} · ${a.typeLabel}`}
              aria-label={`${a.time}, ${a.name}, ${a.typeLabel}`}
              className="group absolute top-1/2 -translate-y-1/2 focus-visible:outline-gold-300"
              style={{
                left: `${pct(a.hour)}%`,
                width: `max(10px, ${(a.duration / 60 / (END - START)) * 100}%)`,
                marginTop: i % 2 === 0 ? -10 : 10,
              }}
            >
              <span
                className="block h-[14px] rounded-full ring-1 ring-black/20 transition group-hover:scale-y-125"
                style={{ background: a.color, opacity: a.done ? 0.35 : 1 }}
              />
            </Link>
          ))}
          {/* ahora */}
          {showNow && (
            <div className="pointer-events-none absolute inset-y-[-6px] z-10" style={{ left: `${pct(nowHour!)}%` }}>
              <div className="h-full w-[2px] -translate-x-1/2 rounded-full bg-gold-300 shadow-[0_0_12px_2px_rgba(217,185,119,0.6)]" />
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold-300 px-1.5 text-[10.5px] font-semibold text-navy-950">
                ahora
              </span>
            </div>
          )}
        </div>
        <div className="relative mt-2 h-4">
          {hours.map((h) => (
            <span
              key={h}
              className={`tabular absolute -translate-x-1/2 text-[11px] text-[#7f8a9e] ${h % 2 === 0 ? "" : "hidden sm:block"}`}
              style={{ left: `${pct(h)}%` }}
            >
              {h}h
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
