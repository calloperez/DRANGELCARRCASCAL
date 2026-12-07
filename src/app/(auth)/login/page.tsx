import type { Metadata } from "next";
import Image from "next/image";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ motivo?: string }> }) {
  const { motivo } = await searchParams;
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-navy-950 lg:block">
        <Image src="/brand/logo-carrascal.png" alt="Dr. Ángel Carrascal — Cirugía plástica" fill className="object-contain p-16" priority />
      </div>
      <div className="flex items-center justify-center bg-ivory px-6 py-12">
        <div className="w-full max-w-sm">
          <Image src="/brand/monograma.png" alt="" width={56} height={56} className="mb-6 rounded-xl lg:hidden" />
          <h1 className="font-serif text-[34px] font-semibold leading-tight text-ink">Bienvenido</h1>
          <p className="mt-1 text-sm text-stone">Ingresa a Plastic Surgery Pro</p>
          {motivo === "inactividad" && (
            <p role="status" className="mt-5 rounded-lg border border-warning/25 bg-warning/12 px-3 py-2 text-[13px] text-warning">
              Tu sesión se cerró por inactividad.
            </p>
          )}
          <LoginForm />
          <a href="/reservar" className="mt-6 block rounded-xl border border-gold-500/30 bg-gold-500/10 px-4 py-3 text-center text-[13.5px] text-gold-300 hover:bg-gold-500/15">
            ¿Es paciente? <span className="font-semibold">Reserve su cita en línea</span>
          </a>
          <p className="mt-8 text-center text-[11.5px] text-stone">
            Acceso exclusivo para personal autorizado. Toda actividad queda registrada.
          </p>
        </div>
      </div>
    </div>
  );
}
