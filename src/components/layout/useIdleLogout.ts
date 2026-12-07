"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** Minutos sin actividad antes de cerrar sesión (configurable en Fase 2 desde Configuración). */
export const IDLE_MINUTES = 15;
const WARNING_SECONDS = 60;

/**
 * Cierra la sesión por inactividad. Devuelve los segundos restantes
 * mientras se muestra el aviso, o null si no hay aviso activo.
 */
export function useIdleLogout() {
  const router = useRouter();
  const last = useRef(Date.now());
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const bump = () => {
      last.current = Date.now();
    };
    const events = ["mousemove", "keydown", "pointerdown", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));

    const timer = window.setInterval(() => {
      const idleMs = Date.now() - last.current;
      const left = Math.ceil((IDLE_MINUTES * 60_000 - idleMs) / 1000);
      if (left <= 0) {
        window.clearInterval(timer);
        // Fase 2: aquí se invoca supabase.auth.signOut() antes de redirigir.
        router.replace("/login?motivo=inactividad");
      } else {
        setRemaining(left <= WARNING_SECONDS ? left : null);
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, bump));
    };
  }, [router]);

  return remaining;
}
