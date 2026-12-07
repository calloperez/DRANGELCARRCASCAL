"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import { Field, GhostButton, GoldButton, SectionTitle, inputCls } from "@/components/ui/form";
import { createPatient } from "@/lib/store/db";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });

const schema = z.object({
  firstName: z.string().trim().min(2, "Escriba los nombres"),
  lastName: z.string().trim().min(2, "Escriba los apellidos"),
  docType: z.enum(["CC", "CE", "PA", "TI", "RC"]),
  docNumber: z.string().trim().regex(/^[A-Za-z0-9]{4,15}$/, "Documento no válido"),
  birthDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida")
    .refine((d) => d <= today(), "La fecha no puede ser futura")
    .refine((d) => d >= "1900-01-01", "Fecha no válida"),
  sex: z.enum(["F", "M"], { error: "Seleccione el sexo" }),
  phone: z.string().trim().regex(/^\+?[\d\s]{7,16}$/, "Teléfono no válido"),
  whatsapp: z.string().trim().optional(),
  email: z.union([z.literal(""), z.string().trim().email("Correo no válido")]).optional(),
  address: z.string().trim().optional(),
  city: z.string().trim().optional(),
  occupation: z.string().trim().optional(),
  eps: z.string().trim().optional(),
  emergencyName: z.string().trim().optional(),
  emergencyRelation: z.string().trim().optional(),
  emergencyPhone: z.string().trim().optional(),
  source: z.string().optional(),
  firstVisit: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida"),
});
type Errors = Partial<Record<keyof z.infer<typeof schema> | "form", string>>;

const SOURCES = ["Instagram", "Facebook", "TikTok", "Google", "Página web", "Recomendación de paciente", "Otro médico", "Otro"];

export function NewPatientForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      const errs: Errors = {};
      parsed.error.issues.forEach((i) => (errs[i.path[0] as keyof Errors] ??= i.message));
      setErrors(errs);
      setTimeout(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(), 0);
      return;
    }
    setSaving(true);
    try {
      const d = parsed.data;
      const p = await createPatient({ ...d, email: d.email || undefined, whatsapp: d.whatsapp || d.phone });
      router.push(`/pacientes/${p.id}?tab=historia`);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "No se pudo guardar el paciente." });
      setSaving(false);
    }
  }

  const f = (name: keyof z.infer<typeof schema>, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, className?: string) => (
    <Field label={label} error={errors[name]} className={className}>
      <input name={name} className={inputCls(errors[name])} aria-invalid={!!errors[name]} {...props} />
    </Field>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Card className="p-5 sm:p-6">
        <SectionTitle title="Identificación" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {f("firstName", "Nombres", { autoComplete: "off" })}
          {f("lastName", "Apellidos", { autoComplete: "off" })}
          <Field label="Documento de identidad" error={errors.docNumber}>
            <span className="flex gap-2">
              <select name="docType" defaultValue="CC" className={inputCls(false, "w-[86px] shrink-0")} aria-label="Tipo de documento">
                {["CC", "CE", "PA", "TI", "RC"].map((t) => <option key={t}>{t}</option>)}
              </select>
              <input name="docNumber" inputMode="numeric" className={inputCls(errors.docNumber, "min-w-0 flex-1")} aria-invalid={!!errors.docNumber} />
            </span>
          </Field>
          {f("birthDate", "Fecha de nacimiento", { type: "date", max: today() })}
          <Field label="Sexo" error={errors.sex}>
            <select name="sex" defaultValue="" className={inputCls(errors.sex)} aria-invalid={!!errors.sex}>
              <option value="" disabled>Seleccione…</option>
              <option value="F">Femenino</option>
              <option value="M">Masculino</option>
            </select>
          </Field>
          {f("occupation", "Ocupación")}
          {f("eps", "EPS / medicina prepagada")}
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionTitle title="Contacto" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {f("phone", "Celular", { type: "tel", inputMode: "tel", placeholder: "300 123 4567" })}
          {f("whatsapp", "WhatsApp (si es distinto)", { type: "tel", inputMode: "tel" })}
          {f("email", "Correo electrónico", { type: "email" })}
          {f("address", "Dirección", {}, "sm:col-span-2")}
          {f("city", "Ciudad", { defaultValue: "Valledupar" })}
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <SectionTitle title="Contacto de emergencia y captación" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {f("emergencyName", "Nombre del contacto")}
          {f("emergencyRelation", "Parentesco")}
          {f("emergencyPhone", "Teléfono del contacto", { type: "tel" })}
          {f("firstVisit", "Fecha de primera consulta", { type: "date", defaultValue: today() })}
          <Field label="¿Cómo nos conoció?">
            <select name="source" defaultValue="" className={inputCls()}>
              <option value="">Seleccione…</option>
              {SOURCES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
        </div>
      </Card>

      {errors.form && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-[13.5px] text-danger">{errors.form}</p>}

      <div className="flex flex-wrap justify-end gap-3">
        <GhostButton type="button" onClick={() => router.back()}>Cancelar</GhostButton>
        <GoldButton type="submit" disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" />}
          {saving ? "Guardando…" : "Guardar y abrir historia clínica"}
        </GoldButton>
      </div>
    </form>
  );
}
