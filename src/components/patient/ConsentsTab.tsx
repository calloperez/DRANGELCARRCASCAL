"use client";

import { useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Check, FileSignature, Loader2, Plus, Printer, ShieldCheck, X } from "lucide-react";
import { CONSENT_TEMPLATES, renderConsentText, templateFor } from "@/lib/clinical/consents";
import { listConsents, saveConsent, voidConsent, type ConsentDoc } from "@/lib/store/db";
import { useLive } from "@/lib/store/useLive";
import { ageOf, fullName, type PatientInfo } from "@/lib/patient";
import { Field, GhostButton, GoldButton, Toast, escapeHtml, inputCls } from "@/components/ui/form";
import { SignaturePad, type SignaturePadHandle } from "@/components/ui/SignaturePad";
import { printDocument } from "@/lib/print";

const TZ = "America/Bogota";
const stamp = (iso: string) => new Date(iso).toLocaleString("es-CO", { dateStyle: "long", timeStyle: "short", timeZone: TZ });
const longDate = () => new Date().toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });

export function ConsentsTab({ patient, procedures, initialTemplate }: { patient: PatientInfo; procedures: string[]; initialTemplate?: string }) {
  const consents = useLive(() => listConsents(patient.id), ["consents"], [patient.id]);
  const [creating, setCreating] = useState<string | null>(initialTemplate ?? null);
  const [toast, setToast] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const suggested = useMemo<string[]>(() => [...new Set(procedures.map(templateFor))], [procedures]);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2600);
  };

  if (creating)
    return (
      <>
        <ConsentForm
          patient={patient}
          templateKey={creating}
          onCancel={() => setCreating(null)}
          onSaved={(c) => {
            setCreating(null);
            flash(`${c.title.replace("Consentimiento informado · ", "Consentimiento de ")} firmado`);
          }}
        />
        <Toast message={toast} />
      </>
    );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[13px] font-medium text-ink">Nuevo consentimiento</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {CONSENT_TEMPLATES.map((t) => (
            <button
              key={t.key}
              onClick={() => setCreating(t.key)}
              className={clsx(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] transition hover:border-gold-500/60",
                suggested.includes(t.key) ? "border-gold-500/60 bg-gold-500/10 text-gold-300" : "border-line text-graphite",
              )}
            >
              <Plus className="size-3.5" />
              {t.title.replace("Consentimiento informado · ", "").replace("Consentimiento para ", "")}
            </button>
          ))}
        </div>
        {suggested.length > 0 && <p className="mt-2 text-[12px] text-stone">Resaltados: sugeridos según los procedimientos del paciente.</p>}
      </div>

      <div>
        <p className="mb-2 text-[13px] font-medium text-ink">Consentimientos firmados</p>
        {consents.data?.length === 0 && (
          <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-[13.5px] text-stone">Aún no hay consentimientos firmados para este paciente.</p>
        )}
        <ul className="space-y-3">
          {consents.data?.map((c) => (
            <li key={c.id} className="rounded-xl border border-line px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={clsx("flex items-center gap-2 text-[14px] font-medium", c.voidedAt ? "text-stone line-through" : "text-ink")}>
                    <FileSignature className="size-4 shrink-0 text-gold-300" /> {c.title}
                  </p>
                  <p className="mt-0.5 text-[12px] text-stone">Firmado el {stamp(c.signedAt)} · huella {c.contentHash.slice(0, 12)}</p>
                  {c.options && (
                    <p className="mt-1 text-[12px] text-graphite">
                      {CONSENT_TEMPLATES.find((t) => t.key === "fotografia")!
                        .options!.filter((o) => c.options![o.key])
                        .map((o) => o.label.split(":")[0].split(" (")[0])
                        .join(" · ")}
                    </p>
                  )}
                  {c.voidedAt && <p className="mt-1 text-[12px] text-danger">Revocado el {stamp(c.voidedAt)}: {c.voidReason}</p>}
                </div>
                <div className="flex gap-2">
                  <GhostButton className="h-9" onClick={() => printConsent(patient, c)}>
                    <Printer className="size-4" /> Imprimir / PDF
                  </GhostButton>
                  {!c.voidedAt && revoking !== c.id && (
                    <GhostButton className="h-9" onClick={() => { setRevoking(c.id); setReason(""); }}>Revocar</GhostButton>
                  )}
                </div>
              </div>
              {revoking === c.id && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo de la revocatoria" className={inputCls(false, "h-9 min-w-[220px] flex-1")} />
                  <GhostButton className="h-9" onClick={() => setRevoking(null)}>Cancelar</GhostButton>
                  <GoldButton
                    className="h-9"
                    disabled={reason.trim().length < 3}
                    onClick={async () => {
                      await voidConsent(c.id, reason.trim());
                      setRevoking(null);
                      flash("Consentimiento revocado");
                    }}
                  >
                    Revocar
                  </GoldButton>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      <p className="text-[12px] text-stone">Los textos son plantillas base: el cirujano puede ajustarlos en las observaciones de cada caso.</p>
      <Toast message={toast} />
    </div>
  );
}

function ConsentForm({ patient, templateKey, onCancel, onSaved }: { patient: PatientInfo; templateKey: string; onCancel: () => void; onSaved: (c: ConsentDoc) => void }) {
  const t = CONSENT_TEMPLATES.find((x) => x.key === templateKey)!;
  const age = ageOf(patient.birthDate);
  const [notes, setNotes] = useState("");
  const [representative, setRepresentative] = useState("");
  const [city, setCity] = useState("Valledupar");
  const [options, setOptions] = useState<Record<string, boolean>>(() => Object.fromEntries((t.options ?? []).map((o) => [o.key, !!o.required])));
  const [ack, setAck] = useState(false);
  const [witness, setWitness] = useState("");
  const [sig, setSig] = useState({ patient: true, surgeon: true });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const patientPad = useRef<SignaturePadHandle>(null);
  const surgeonPad = useRef<SignaturePadHandle>(null);
  const witnessPad = useRef<SignaturePadHandle>(null);

  const text = renderConsentText(t, { patient: fullName(patient), doc: `${patient.docType} ${patient.docNumber}`, age, city, date: longDate(), notes, representative });

  const submit = async () => {
    setError(null);
    if (age < 18 && representative.trim().length < 5) return setError("Escriba el nombre del representante legal.");
    if (templateKey === "general" && notes.trim().length < 10) return setError("Describa el procedimiento en las observaciones.");
    if (!ack) return setError("El paciente debe confirmar que leyó y entendió el documento.");
    if (sig.patient) return setError(`Falta la firma del ${age < 18 ? "representante legal" : "paciente"}.`);
    if (sig.surgeon) return setError("Falta la firma del cirujano.");
    setSaving(true);
    const doc = await saveConsent({
      patientId: patient.id,
      templateKey,
      title: t.title,
      body: text,
      options: t.options ? options : undefined,
      patientSignature: patientPad.current!.toDataURL(),
      surgeonSignature: surgeonPad.current!.toDataURL(),
      witnessName: witness.trim() || undefined,
      witnessSignature: witness.trim() && !witnessPad.current?.isEmpty() ? witnessPad.current!.toDataURL() : undefined,
    });
    setSaving(false);
    onSaved(doc);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-serif text-[26px] font-semibold leading-tight text-ink">{t.title}</h3>
        <button onClick={onCancel} aria-label="Cerrar" className="p-1 text-stone hover:text-ink"><X className="size-5" /></button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ciudad">
          <input value={city} onChange={(e) => setCity(e.target.value)} className={inputCls()} />
        </Field>
        {age < 18 && (
          <Field label="Representante legal (nombre y documento)">
            <input value={representative} onChange={(e) => setRepresentative(e.target.value)} className={inputCls()} />
          </Field>
        )}
      </div>

      {t.options && (
        <fieldset className="rounded-xl border border-line p-4">
          <legend className="px-1 text-[13px] font-medium text-ink">Autorizaciones</legend>
          <div className="space-y-2.5">
            {t.options.map((o) => (
              <label key={o.key} className={clsx("flex gap-3 text-[13.5px]", o.required ? "text-stone" : "text-graphite")}>
                <input
                  type="checkbox"
                  checked={!!options[o.key]}
                  disabled={o.required}
                  onChange={(e) => setOptions((s) => ({ ...s, [o.key]: e.target.checked }))}
                  className="mt-0.5 size-5 shrink-0 accent-[#b8924a]"
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <Field label={templateKey === "general" ? "Procedimiento y observaciones del caso (obligatorio)" : "Observaciones específicas del caso (opcional)"}>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej.: implantes redondos de 300 cc, plano dual; combinación con liposucción de flancos" className={inputCls(false, "h-auto py-2.5")} />
      </Field>

      <div className="max-h-[420px] overflow-y-auto rounded-xl border border-line bg-white/[0.02] px-5 py-4 text-[13.5px] leading-relaxed text-graphite">
        {text.split("\n").map((l, i) => {
          const m = l.match(/^([A-ZÁÉÍÓÚ ]+:)(.*)$/);
          return (
            <p key={i} className={clsx("mb-2", l.startsWith("•") && "pl-3", m && "mt-3")}>
              {m ? (
                <>
                  <strong className="text-ink">{m[1]}</strong>
                  {m[2]}
                </>
              ) : (
                l
              )}
            </p>
          );
        })}
      </div>

      <label className="flex gap-3 text-[13.5px] text-graphite">
        <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#b8924a]" />
        {age < 18 ? "Como representante legal" : "El paciente"} confirma que leyó el documento completo, recibió explicación verbal y resolvió sus dudas.
      </label>

      <div className="grid gap-5 sm:grid-cols-2">
        <SignaturePad ref={patientPad} label={age < 18 ? "Firma del representante legal" : `Firma de ${patient.firstName} ${patient.lastName}`} onChange={(e) => setSig((s) => ({ ...s, patient: e }))} />
        <SignaturePad ref={surgeonPad} label="Firma del cirujano · Dr. Ángel Carrascal" onChange={(e) => setSig((s) => ({ ...s, surgeon: e }))} />
      </div>

      <details className="rounded-xl border border-line px-4 py-3">
        <summary className="cursor-pointer text-[13px] text-graphite">Agregar testigo (opcional)</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label="Nombre y documento del testigo">
            <input value={witness} onChange={(e) => setWitness(e.target.value)} className={inputCls()} />
          </Field>
          <SignaturePad ref={witnessPad} label="Firma del testigo" />
        </div>
      </details>

      {error && <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger">{error}</p>}

      <div className="flex flex-wrap justify-end gap-2">
        <GhostButton onClick={onCancel}>Cancelar</GhostButton>
        <GoldButton onClick={submit} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />} Firmar consentimiento
        </GoldButton>
      </div>
      <p className="flex items-center gap-1.5 text-[12px] text-stone">
        <Check className="size-3.5" /> Al firmar se registra la fecha, la hora y una huella digital del documento que impide modificarlo sin que se note.
      </p>
    </div>
  );
}

export function printConsent(patient: PatientInfo, c: ConsentDoc) {
  const t = CONSENT_TEMPLATES.find((x) => x.key === c.templateKey);
  const paragraphs = c.body
    .split("\n")
    .map((l) => {
      const m = l.match(/^([A-ZÁÉÍÓÚ ]+:)(.*)$/);
      if (m) return `<p><strong>${escapeHtml(m[1])}</strong>${escapeHtml(m[2])}</p>`;
      return l.startsWith("•") ? `<p style="margin-left:14px">${escapeHtml(l)}</p>` : `<p>${escapeHtml(l)}</p>`;
    })
    .join("");
  const opts =
    t?.options && c.options
      ? `<h2>Autorizaciones</h2><ul>${t.options.map((o) => `<li>${c.options![o.key] ? "☑" : "☐"} ${escapeHtml(o.label)}</li>`).join("")}</ul>`
      : "";
  const sig = (img: string | undefined, label: string) => (img ? `<div><img src="${img}" alt=""><div class="line">${escapeHtml(label)}</div></div>` : "");
  const html = `<h1>${escapeHtml(c.title)}</h1>
<div class="meta">${escapeHtml(fullName(patient))} · ${escapeHtml(patient.docType)} ${escapeHtml(patient.docNumber)}<br>Firmado electrónicamente el ${escapeHtml(stamp(c.signedAt))} · Huella SHA-256: ${escapeHtml(c.contentHash)}</div>
${c.voidedAt ? `<p class="void">REVOCADO el ${escapeHtml(stamp(c.voidedAt))}: ${escapeHtml(c.voidReason)}</p>` : ""}
${paragraphs}${opts}
<div class="sig">${sig(c.patientSignature, fullName(patient))}${sig(c.surgeonSignature, "Dr. Ángel Carrascal · Cirujano plástico")}${sig(c.witnessSignature, `Testigo: ${c.witnessName ?? ""}`)}</div>`;
  printDocument(`${c.title} - ${fullName(patient)}`, html);
}
