"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/primitives";

const schema = z.object({
  email: z.string().trim().min(1, "Escribe tu correo").email("Correo no válido"),
  password: z.string().min(8, "La contraseña tiene al menos 8 caracteres"),
});

type Errors = Partial<Record<"email" | "password", string>>;

export function LoginForm() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = schema.safeParse({ email: form.get("email"), password: form.get("password") });
    if (!parsed.success) {
      const errs: Errors = {};
      parsed.error.issues.forEach((i) => (errs[i.path[0] as keyof Errors] ??= i.message));
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);
    // Fase 2: supabase.auth.signInWithPassword + segundo paso MFA (TOTP).
    await new Promise((r) => setTimeout(r, 500));
    router.push("/dashboard");
  }

  const input =
    "mt-1.5 h-11 w-full rounded-lg border bg-surface px-3 text-[14px] text-graphite focus:outline-none focus:border-gold-500";

  return (
    <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
      <div>
        <label htmlFor="email" className="text-[13px] font-medium text-graphite">Correo electrónico</label>
        <input id="email" name="email" type="email" autoComplete="username" className={`${input} ${errors.email ? "border-danger" : "border-line"}`} aria-invalid={!!errors.email} aria-describedby="email-error" />
        {errors.email && <p id="email-error" className="mt-1 text-[12px] text-danger">{errors.email}</p>}
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="text-[13px] font-medium text-graphite">Contraseña</label>
          <button type="button" onClick={() => setNotice("La recuperación segura por enlace de un solo uso se activa en la Fase 2.")} className="text-[12px] font-medium text-gold-700 hover:underline">
            ¿Olvidaste tu contraseña?
          </button>
        </div>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" className={`${input} pr-10 ${errors.password ? "border-danger" : "border-line"}`} aria-invalid={!!errors.password} aria-describedby="password-error" />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 mt-[3px] -translate-y-1/2 p-1.5 text-stone" aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {errors.password && <p id="password-error" className="mt-1 text-[12px] text-danger">{errors.password}</p>}
      </div>
      {notice && <p role="status" className="rounded-lg bg-champagne-50 px-3 py-2 text-[12.5px] text-gold-700">{notice}</p>}
      <Button type="submit" disabled={loading} className="h-11 w-full">
        {loading && <Loader2 className="size-4 animate-spin" />}
        {loading ? "Ingresando…" : "Ingresar"}
      </Button>
      <p className="rounded-lg border border-dashed border-champagne px-3 py-2 text-center text-[11.5px] text-stone">
        Modo demostración: cualquier correo válido y contraseña de 8 caracteres entra con datos ficticios. La autenticación real llega en la Fase 2.
      </p>
    </form>
  );
}
