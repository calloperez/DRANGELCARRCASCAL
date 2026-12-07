import type { Metadata } from "next";
import Image from "next/image";
import { MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { availableSlots } from "@/lib/booking";
import { BookingWizard } from "./BookingWizard";

export const metadata: Metadata = {
  title: "Reservar cita · Dr. Ángel Carrascal",
  description: "Solicite su cita con el Dr. Ángel Carrascal, cirujano plástico en Valledupar.",
  robots: { index: true, follow: true },
};

export const dynamic = "force-dynamic";

export default function ReservarPage() {
  const days = availableSlots(21);
  return (
    <div className="relative isolate min-h-dvh overflow-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(70%_50%_at_80%_0%,rgba(184,146,74,0.18),transparent_60%),radial-gradient(60%_50%_at_0%_100%,rgba(40,70,120,0.28),transparent_60%)]" />
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 lg:pt-14">
        {/* Marca */}
        <aside className="min-w-0 lg:sticky lg:top-10 lg:self-start">
          <div className="relative mx-auto w-full max-w-[420px] overflow-hidden rounded-[28px] border border-gold-500/25 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)]">
            <Image src="/brand/logo-carrascal.png" alt="Dr. Ángel Carrascal — Cirugía plástica estética, reconstructiva y funcional" width={1254} height={1254} priority className="h-auto w-full" />
          </div>
          <ul className="mx-auto mt-6 max-w-[420px] space-y-3 text-[13.5px] text-stone">
            <li className="flex gap-3"><MapPin className="mt-0.5 size-4 shrink-0 text-gold-300" /> Consultas presenciales en Valledupar y virtuales para todo el país.</li>
            <li className="flex gap-3"><MessageCircle className="mt-0.5 size-4 shrink-0 text-gold-300" /> Confirmamos su cita por WhatsApp en horario hábil.</li>
            <li className="flex gap-3"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-gold-300" /> Sus datos se tratan de forma confidencial según la Ley 1581 de 2012.</li>
          </ul>
        </aside>

        {/* Reserva */}
        <main className="min-w-0 rounded-[28px] border border-line bg-surface/60 p-5 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.9)] backdrop-blur-md sm:p-8">
          <p className="text-[13px] text-gold-300">Reserva en línea</p>
          <h1 className="mt-1 font-serif text-[38px] font-semibold leading-[1.05] text-ink sm:text-[44px]">Agende su cita</h1>
          <p className="mb-8 mt-2 text-[14.5px] text-stone">Elija el tipo de consulta y el horario que mejor le funcione. Toma menos de dos minutos.</p>
          <BookingWizard days={days} />
        </main>
      </div>
    </div>
  );
}
