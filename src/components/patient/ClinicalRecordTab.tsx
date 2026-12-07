"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Check, FilePen, History, Loader2, PenLine, Printer, ShieldCheck, X } from "lucide-react";
import { SECTIONS, REQUIRED_TO_SIGN, isFilled, type Ctx, type FieldDef, type Values } from "@/lib/clinical/schema";
import { discardDraft, getDraft, listRecordVersions, saveDraft, signRecordVersion, type RecordVersion } from "@/lib/store/db";
import { useLive } from "@/lib/store/useLive";
import { ageOf, fullName, type PatientInfo } from "@/lib/patient";
import { Field, GhostButton, GoldButton, Toast, escapeHtml, inputCls } from "@/components/ui/form";
import { printDocument } from "@/lib/print";
import { Portal } from "@/components/ui/Portal";
import { EvolutionNotes } from "./EvolutionNotes";

const TZ = "America/Bogota";
const todayYmd = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });
const stamp = (iso: string) => new Date(iso).toLocaleString("es-CO", { dateStyle: "long", timeStyle: "short", timeZone: TZ });

export function ClinicalRecordTab({ patient }: { patient: PatientInfo }) {
  const ctx: Ctx = { age: ageOf(patient.birthDate), sex: patient.sex };
  const versions = useLive(() => listRecordVersions(patient.id), ["recordVersions"], [patient.id]);
  const [mode, setMode] = useState<"view" | "edit" | null>(null);
  const [viewIdx, setViewIdx] = useState<number | null>(null);
  const [values, setValues] = useState<Values>({});
  const [draftAt, setDraftAt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const list = versions.data;
  const latest = list?.at(-1);

  // Modo inicial: si hay borrador, se retoma; si hay versión firmada, se muestra; si no, se abre en blanco
  useEffect(() => {
    if (!list || mode !== null) return;
    getDraft(patient.id).then((d) => {
      if (d) {
        setValues(d.content as Values);
        setDraftAt(d.updatedAt);
        setMode("edit");
      } else if (list.length) {
        setMode("view");
      } else {
        setValues({ visitDate: todayYmd() });
        setMode("edit");
      }
    });
  }, [list, mode, patient.id]);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2600);
  };

  if (!list || mode === null)
    return (
      <div className="grid place-items-center py-16 text-stone">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );

  if (mode === "view" && latest) {
    const shown = viewIdx !== null ? list[viewIdx] : latest;
    return (
      <div className="space-y-6">
        <VersionView
          version={shown}
          isLatest={shown.id === latest.id}
          ctx={ctx}
          onEdit={() => {
            setValues({ ...(latest.content as Values), visitDate: todayYmd() });
            setMode("edit");
          }}
          onPrint={() => printRecord(patient, shown, ctx)}
        />
        {list.length > 1 && (
          <div className="rounded-xl border border-line">
            <p className="flex items-center gap-2 border-b border-line px-4 py-2.5 text-[13px] font-medium text-ink">
              <History className="size-4 text-gold-300" /> Historial de versiones
            </p>
            <ul className="divide-y divide-line">
              {[...list].reverse().map((v) => (
                <li key={v.id}>
                  <button
                    onClick={() => setViewIdx(list.indexOf(v))}
                    className={clsx("flex w-full flex-wrap items-center gap-x-3 px-4 py-2.5 text-left text-[13px] hover:bg-white/[0.03]", v.id === shown.id && "bg-gold-500/[0.08]")}
                  >
                    <span className="font-medium text-ink">Versión {v.version}</span>
                    <span className="text-stone">{stamp(v.signedAt)} · {v.signedBy}</span>
                    {v.changeReason && <span className="text-graphite">— {v.changeReason}</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <EvolutionNotes patientId={patient.id} />
      </div>
    );
  }

  return (
    <>
      <Editor
        patient={patient}
        ctx={ctx}
        values={values}
        setValues={setValues}
        nextVersion={(latest?.version ?? 0) + 1}
        draftAt={draftAt}
        onDraftSaved={setDraftAt}
        onCancel={async () => {
          await discardDraft(patient.id);
          setDraftAt(null);
          if (latest) setMode("view");
          else setValues({ visitDate: todayYmd() });
          flash("Cambios descartados");
        }}
        onSigned={(v) => {
          setDraftAt(null);
          setViewIdx(null);
          setMode("view");
          flash(`Versión ${v.version} firmada y guardada`);
        }}
      />
      {latest && (
        <div className="mt-8">
          <EvolutionNotes patientId={patient.id} />
        </div>
      )}
      <Toast message={toast} />
    </>
  );
}

/* ---------------- Editor ---------------- */

function Editor({
  patient,
  ctx,
  values,
  setValues,
  nextVersion,
  draftAt,
  onDraftSaved,
  onCancel,
  onSigned,
}: {
  patient: PatientInfo;
  ctx: Ctx;
  values: Values;
  setValues: React.Dispatch<React.SetStateAction<Values>>;
  nextVersion: number;
  draftAt: string | null;
  onDraftSaved: (at: string) => void;
  onCancel: () => void;
  onSigned: (v: RecordVersion) => void;
}) {
  const [signing, setSigning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [changeReason, setChangeReason] = useState("");
  const [missing, setMissing] = useState<string[]>([]);
  const timer = useRef<number | null>(null);
  const dirty = useRef(false);

  const visible = useMemo(() => SECTIONS.filter((s) => !s.when || s.when(values, ctx)), [values, ctx]);

  // Autoguardado del borrador 1 s después del último cambio
  useEffect(() => {
    if (!dirty.current) return;
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      await saveDraft(patient.id, values);
      onDraftSaved(new Date().toISOString());
    }, 1000);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [values, patient.id, onDraftSaved]);

  const set = (k: string, v: string | string[] | undefined) => {
    dirty.current = true;
    setValues((prev) => ({ ...prev, [k]: v }));
  };

  const trySign = () => {
    const miss = REQUIRED_TO_SIGN.filter((r) => !isFilled(values[r.key])).map((r) => r.label);
    setMissing(miss);
    if (miss.length) {
      document.getElementById(`f-${REQUIRED_TO_SIGN.find((r) => !isFilled(values[r.key]))!.key}`)?.focus();
      return;
    }
    setSigning(true);
  };

  const confirmSign = async () => {
    if (nextVersion > 1 && changeReason.trim().length < 3) return;
    setBusy(true);
    // Los campos calculados se guardan con su valor al momento de firmar
    const snapshot: Values = { ...values };
    SECTIONS.forEach((s) =>
      s.fields.forEach((f) => {
        if (f.type !== "computed") return;
        const r = f.compute(values, ctx);
        if (!r.startsWith("Ingrese")) snapshot[f.key] = r;
      }),
    );
    const v = await signRecordVersion(patient.id, snapshot, nextVersion > 1 ? changeReason.trim() : undefined);
    setBusy(false);
    setSigning(false);
    onSigned(v);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[200px_minmax(0,1fr)]">
      <nav aria-label="Secciones de la historia" className="hidden xl:block">
        <ul className="sticky top-24 space-y-0.5 text-[13px]">
          {visible.map((s) => (
            <li key={s.key}>
              <a href={`#hc-${s.key}`} className="block rounded-md px-2.5 py-1.5 text-stone hover:bg-white/[0.04] hover:text-ink">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="min-w-0 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-500/25 bg-gold-500/[0.06] px-4 py-3">
          <div className="text-[13px]">
            <p className="font-medium text-ink">
              <FilePen className="mr-1.5 inline size-4 text-gold-300" />
              Historia clínica · versión {nextVersion} en edición
            </p>
            <p className="mt-0.5 text-stone">
              {draftAt ? `Borrador guardado automáticamente · ${new Date(draftAt).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", timeZone: TZ })}` : "Los cambios se guardan como borrador mientras escribe"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <GhostButton onClick={onCancel}>Descartar</GhostButton>
            <GoldButton onClick={trySign}>
              <PenLine className="size-4" /> Firmar versión {nextVersion}
            </GoldButton>
          </div>
        </div>

        {missing.length > 0 && (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-[13px] text-danger">
            Para firmar complete: {missing.join(", ")}.
          </p>
        )}

        {visible.map((s) => (
          <section key={s.key} id={`hc-${s.key}`} className="scroll-mt-24">
            <h3 className="mb-4 border-b border-line pb-2 font-serif text-[22px] font-semibold text-ink">{s.title}</h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {s.fields.map((f) => (
                <FieldInput key={f.key} f={f} value={values[f.key]} onChange={(v) => set(f.key, v)} values={values} ctx={ctx} invalid={missing.length > 0 && REQUIRED_TO_SIGN.some((r) => r.key === f.key) && !isFilled(values[f.key])} />
              ))}
            </div>
          </section>
        ))}

        <div className="flex justify-end gap-2 border-t border-line pt-5">
          <GhostButton onClick={onCancel}>Descartar</GhostButton>
          <GoldButton onClick={trySign}>
            <PenLine className="size-4" /> Firmar versión {nextVersion}
          </GoldButton>
        </div>
      </div>

      {signing && (
        <Portal>
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="sign-title">
          <div className="w-full max-w-md rounded-2xl border border-line bg-[#0d1a2d] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <h2 id="sign-title" className="font-serif text-[24px] font-semibold text-ink">Firmar versión {nextVersion}</h2>
              <button onClick={() => setSigning(false)} aria-label="Cerrar" className="p-1 text-stone hover:text-ink"><X className="size-5" /></button>
            </div>
            <p className="mt-2 text-[13.5px] text-stone">
              Una vez firmada, esta versión no se puede modificar. Los cambios posteriores generan una versión nueva y la anterior queda en el historial.
            </p>
            <dl className="mt-4 space-y-1.5 rounded-xl border border-line px-4 py-3 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-stone">Paciente</dt><dd className="text-ink">{fullName(patient)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-stone">Profesional</dt><dd className="text-ink">Dr. Ángel Carrascal</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-stone">Fecha y hora</dt><dd className="text-ink">{stamp(new Date().toISOString())}</dd></div>
            </dl>
            {nextVersion > 1 && (
              <Field label="Motivo de la modificación" className="mt-4" error={changeReason.trim().length < 3 ? "Requerido" : undefined}>
                <input autoFocus value={changeReason} onChange={(e) => setChangeReason(e.target.value)} placeholder="Ej.: Valoración prequirúrgica, ajuste del plan" className={inputCls()} />
              </Field>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <GhostButton onClick={() => setSigning(false)}>Cancelar</GhostButton>
              <GoldButton onClick={confirmSign} disabled={busy || (nextVersion > 1 && changeReason.trim().length < 3)}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : <ShieldCheck className="size-4" />} Firmar y guardar
              </GoldButton>
            </div>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}

function FieldInput({
  f,
  value,
  onChange,
  values,
  ctx,
  invalid,
}: {
  f: FieldDef;
  value: Values[string];
  onChange: (v: string | string[] | undefined) => void;
  values: Values;
  ctx: Ctx;
  invalid?: boolean;
}) {
  const id = `f-${f.key}`;
  const str = typeof value === "string" ? value : "";
  switch (f.type) {
    case "text":
    case "date":
      return (
        <Field label={f.label} hint={"hint" in f ? f.hint : undefined} className={f.type === "text" && f.wide ? "sm:col-span-2 lg:col-span-3" : undefined} error={invalid ? "Requerido para firmar" : undefined}>
          <input id={id} type={f.type} value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls(invalid)} aria-invalid={invalid} />
        </Field>
      );
    case "textarea":
      return (
        <Field label={f.label} hint={f.hint} className="sm:col-span-2 lg:col-span-3" error={invalid ? "Requerido para firmar" : undefined}>
          <textarea id={id} rows={f.rows ?? 3} value={str} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls(invalid, "h-auto py-2.5 leading-relaxed")} aria-invalid={invalid} />
        </Field>
      );
    case "number":
      return (
        <Field label={f.unit ? `${f.label} (${f.unit})` : f.label}>
          <input id={id} type="number" inputMode="decimal" step={f.step ?? "1"} min={f.min} max={f.max} value={str} onChange={(e) => onChange(e.target.value)} className={inputCls(false, "tabular")} />
        </Field>
      );
    case "select":
      return (
        <Field label={f.label} className={f.wide ? "sm:col-span-2" : undefined}>
          <select id={id} value={str} onChange={(e) => onChange(e.target.value || undefined)} className={inputCls()}>
            <option value="">—</option>
            {f.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        </Field>
      );
    case "checks": {
      const arr = Array.isArray(value) ? value : [];
      return (
        <fieldset className="sm:col-span-2 lg:col-span-3">
          <legend className="text-[12.5px] font-medium text-graphite">{f.label}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {f.options.map((o) => {
              const on = arr.includes(o);
              return (
                <button
                  type="button"
                  key={o}
                  aria-pressed={on}
                  onClick={() => onChange(on ? arr.filter((x) => x !== o) : [...arr, o])}
                  className={clsx(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] transition",
                    on ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-line text-graphite hover:border-gold-500/50",
                  )}
                >
                  {on && <Check className="size-3.5" />}
                  {o}
                </button>
              );
            })}
          </div>
        </fieldset>
      );
    }
    case "yesno": {
      const [ans, detail = ""] = str.split("|");
      return (
        <div className="sm:col-span-2 lg:col-span-3">
          <span className="text-[12.5px] font-medium text-graphite">{f.label}</span>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {["No", "Sí"].map((o) => (
              <button
                type="button"
                key={o}
                aria-pressed={ans === o}
                onClick={() => onChange(o === "No" ? "No" : `Sí|${detail}`)}
                className={clsx("h-9 rounded-lg border px-4 text-[13px]", ans === o ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-line text-graphite hover:border-gold-500/50")}
              >
                {o}
              </button>
            ))}
            {ans === "Sí" && f.detail && (
              <input
                value={detail}
                onChange={(e) => onChange(`Sí|${e.target.value}`)}
                placeholder={f.detail}
                aria-label={`${f.label}: ${f.detail}`}
                className={inputCls(false, "h-9 min-w-[220px] flex-1")}
              />
            )}
          </div>
        </div>
      );
    }
    case "computed":
      return (
        <div className={clsx(f.key === "capriniScore" && "sm:col-span-2 lg:col-span-3")}>
          <span className="text-[12.5px] font-medium text-graphite">{f.label}</span>
          <p className="mt-1.5 rounded-lg border border-gold-500/25 bg-gold-500/[0.07] px-3 py-2.5 text-[13.5px] text-gold-300">{f.compute(values, ctx)}</p>
        </div>
      );
  }
}

/* ---------------- Vista de versión firmada ---------------- */

export function displayValue(f: FieldDef, v: Values[string]): string | null {
  if (!isFilled(v)) return null;
  if (f.type === "computed" && String(v).startsWith("Ingrese")) return null;
  if (Array.isArray(v)) return v.join(", ");
  const s = String(v);
  if (f.type === "yesno") {
    const [a, d] = s.split("|");
    return d ? `${a}: ${d}` : a;
  }
  if (f.type === "number" && f.unit) return `${s} ${f.unit}`;
  if (f.type === "date") return new Date(s + "T12:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });
  return s;
}

function VersionView({ version, isLatest, ctx, onEdit, onPrint }: { version: RecordVersion; isLatest: boolean; ctx: Ctx; onEdit: () => void; onPrint: () => void }) {
  const v = version.content as Values;
  const sections = SECTIONS.filter((s) => !s.when || s.when(v, ctx))
    .map((s) => ({ s, rows: s.fields.map((f) => ({ f, val: displayValue(f, v[f.key]) })).filter((r) => r.val) }))
    .filter((x) => x.rows.length);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
        <div className="text-[13px]">
          <p className="flex items-center gap-1.5 font-medium text-ink">
            <ShieldCheck className="size-4 text-success" /> Versión {version.version} firmada{!isLatest && " (anterior)"}
          </p>
          <p className="mt-0.5 text-stone">{version.signedBy} · {stamp(version.signedAt)}{version.changeReason ? ` · ${version.changeReason}` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GhostButton onClick={onPrint}><Printer className="size-4" /> Imprimir / PDF</GhostButton>
          {isLatest && <GoldButton onClick={onEdit}><PenLine className="size-4" /> Actualizar historia</GoldButton>}
        </div>
      </div>
      <div className="space-y-7">
        {sections.map(({ s, rows }) => (
          <section key={s.key}>
            <h3 className="mb-3 border-b border-line pb-2 font-serif text-[20px] font-semibold text-ink">{s.title}</h3>
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {rows.map(({ f, val }) => (
                <div key={f.key} className={clsx((f.type === "textarea" || f.type === "checks" || f.key === "capriniScore") && "sm:col-span-2")}>
                  <dt className="text-[12px] text-stone">{f.label}</dt>
                  <dd className="mt-0.5 whitespace-pre-line text-[14px] text-ink">{val}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}

function printRecord(patient: PatientInfo, version: RecordVersion, ctx: Ctx) {
  const v = version.content as Values;
  const body = SECTIONS.filter((s) => !s.when || s.when(v, ctx))
    .map((s) => {
      const rows = s.fields
        .map((f) => ({ f, val: displayValue(f, v[f.key]) }))
        .filter((r) => r.val)
        .map((r) => `<tr><td class="k">${escapeHtml(r.f.label)}</td><td>${escapeHtml(r.val).replace(/\n/g, "<br>")}</td></tr>`)
        .join("");
      return rows ? `<h2>${escapeHtml(s.title)}</h2><table>${rows}</table>` : "";
    })
    .join("");
  const head = `<h1>Historia clínica · Cirugía plástica</h1>
<div class="meta">${escapeHtml(fullName(patient))} · ${escapeHtml(patient.docType)} ${escapeHtml(patient.docNumber)} · ${ageOf(patient.birthDate)} años<br>
Versión ${version.version} firmada por ${escapeHtml(version.signedBy)} el ${escapeHtml(stamp(version.signedAt))}${version.changeReason ? ` · ${escapeHtml(version.changeReason)}` : ""}</div>`;
  const sig = `<div class="sig"><div><div style="height:70px"></div><div class="line">Dr. Ángel Carrascal<br>Cirujano plástico</div></div></div>`;
  printDocument(`Historia clínica - ${fullName(patient)}`, head + body + sig);
}
