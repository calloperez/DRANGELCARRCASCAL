"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import clsx from "clsx";
import { Camera, Columns2, Download, ImagePlus, Loader2, Lock, Trash2, Upload, X } from "lucide-react";
import { activePhotoConsent, addPhoto, listPhotos, voidPhoto, type ClinicalPhoto, type PhotoStage } from "@/lib/store/db";
import { useLive } from "@/lib/store/useLive";
import { fullName, type PatientInfo } from "@/lib/patient";
import { PROCEDURE_OPTIONS } from "@/lib/clinical/schema";
import { Field, GhostButton, GoldButton, Toast, inputCls } from "@/components/ui/form";
import { Portal } from "@/components/ui/Portal";

export const ANGLES = ["Frontal", "Oblicua derecha", "Oblicua izquierda", "Lateral derecha", "Lateral izquierda", "Posterior", "Detalle", "Campo quirúrgico"];
const STAGES: { key: PhotoStage; label: string }[] = [
  { key: "pre", label: "Preoperatoria" },
  { key: "intra", label: "Intraoperatoria" },
  { key: "post", label: "Postoperatoria" },
];
const stageLabel = (s: PhotoStage) => STAGES.find((x) => x.key === s)!.label;
const todayYmd = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });
const fdate = (ymd: string) => new Date(ymd + "T12:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });

/** Reduce a máximo 2000 px y vuelve a codificar en JPEG (elimina metadatos GPS/EXIF). */
async function compress(file: File) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo procesar la imagen"))), "image/jpeg", 0.86));
  return { blob, width: w, height: h };
}

/** URLs temporales para mostrar las fotos guardadas; se liberan al desmontar. */
function useObjectUrls(photos: ClinicalPhoto[] | undefined) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!photos) return;
    const map: Record<string, string> = {};
    photos.forEach((p) => (map[p.id] = URL.createObjectURL(p.blob)));
    setUrls(map);
    return () => Object.values(map).forEach((u) => URL.revokeObjectURL(u));
  }, [photos]);
  return urls;
}

type Pending = { id: string; file: File; preview: string; angle: string };

export function PhotosTab({ patient, onGoConsents }: { patient: PatientInfo; onGoConsents: () => void }) {
  const photos = useLive(() => listPhotos(patient.id), ["photos"], [patient.id]);
  const consent = useLive(async () => (await activePhotoConsent(patient.id)) ?? null, ["consents"], [patient.id]);
  const all = photos.data;
  const active = useMemo(() => all?.filter((p) => !p.voidedAt), [all]);
  const urls = useObjectUrls(all);

  const [filter, setFilter] = useState<PhotoStage | "all">("all");
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState<Pending[]>([]);
  const [meta, setMeta] = useState({ stage: "pre" as PhotoStage, takenAt: todayYmd(), procedure: "", note: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<ClinicalPhoto | null>(null);
  const [compare, setCompare] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2600);
  };

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const imgs = [...files].filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    if (imgs.length < files.length) setError("Algunos archivos no son imágenes y no se agregaron.");
    setPending((p) => [
      ...p,
      ...imgs.map((f, i) => ({ id: crypto.randomUUID(), file: f, preview: URL.createObjectURL(f), angle: ANGLES[(p.length + i) % 5] })),
    ]);
    setUploading(true);
  };

  const removePending = (id: string) =>
    setPending((p) => {
      const x = p.find((q) => q.id === id);
      if (x) URL.revokeObjectURL(x.preview);
      return p.filter((q) => q.id !== id);
    });

  const save = async () => {
    if (!consent.data) return;
    setSaving(true);
    setError(null);
    let ok = 0;
    for (const p of pending) {
      try {
        const { blob, width, height } = await compress(p.file);
        await addPhoto({
          patientId: patient.id,
          stage: meta.stage,
          angle: p.angle,
          takenAt: meta.takenAt,
          procedure: meta.procedure || undefined,
          note: meta.note || undefined,
          blob,
          width,
          height,
          consentId: consent.data.id,
        });
        ok++;
      } catch {
        setError(`No se pudo procesar «${p.file.name}». Si es HEIC, expórtela como JPG.`);
      }
    }
    pending.forEach((p) => URL.revokeObjectURL(p.preview));
    setPending([]);
    setSaving(false);
    setUploading(false);
    if (ok) flash(`${ok} ${ok === 1 ? "foto guardada" : "fotos guardadas"}`);
  };

  if (consent.data === undefined || !all)
    return (
      <div className="grid place-items-center py-16 text-stone">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );

  const visible = (active ?? []).filter((p) => filter === "all" || p.stage === filter);
  const hasPair = (active ?? []).some((p) => p.stage === "pre") && (active ?? []).some((p) => p.stage === "post");

  return (
    <div className="space-y-6">
      {!consent.data ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-gold-500/30 bg-gold-500/[0.07] p-5 sm:flex-row sm:items-center">
          <Lock className="size-5 shrink-0 text-gold-300" />
          <p className="flex-1 text-[13.5px] text-graphite">
            Para cargar fotografías, {patient.firstName} debe firmar primero el <strong className="text-ink">consentimiento de fotografía clínica</strong>.
          </p>
          <GoldButton onClick={onGoConsents}>Firmar consentimiento</GoldButton>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <GoldButton onClick={() => cameraInput.current?.click()}>
            <Camera className="size-4" /> Tomar foto
          </GoldButton>
          <GhostButton onClick={() => fileInput.current?.click()}>
            <Upload className="size-4" /> Subir desde el equipo
          </GhostButton>
          {hasPair && (
            <GhostButton onClick={() => setCompare(true)}>
              <Columns2 className="size-4" /> Comparar antes / después
            </GhostButton>
          )}
          <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          <input ref={fileInput} type="file" accept="image/*,.heic,.heif" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          <span className="ml-auto text-[12px] text-stone">
            {consent.data.options?.advertising ? "Autoriza uso publicitario" : "Solo uso clínico"}
          </span>
        </div>
      )}

      {uploading && pending.length > 0 && (
        <div className="rounded-xl border border-line p-4">
          <p className="mb-3 flex items-center gap-2 text-[14px] font-medium text-ink">
            <ImagePlus className="size-4 text-gold-300" /> {pending.length} {pending.length === 1 ? "foto por guardar" : "fotos por guardar"}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Etapa">
              <select value={meta.stage} onChange={(e) => setMeta((m) => ({ ...m, stage: e.target.value as PhotoStage }))} className={inputCls()}>
                {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </Field>
            <Field label="Fecha de la foto">
              <input type="date" max={todayYmd()} value={meta.takenAt} onChange={(e) => setMeta((m) => ({ ...m, takenAt: e.target.value }))} className={inputCls()} />
            </Field>
            <Field label="Procedimiento">
              <select value={meta.procedure} onChange={(e) => setMeta((m) => ({ ...m, procedure: e.target.value }))} className={inputCls()}>
                <option value="">—</option>
                {PROCEDURE_OPTIONS.map((p) => <option key={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Nota (opcional)">
              <input value={meta.note} onChange={(e) => setMeta((m) => ({ ...m, note: e.target.value }))} placeholder="Ej.: control día 30" className={inputCls()} />
            </Field>
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {pending.map((p) => (
              <li key={p.id} className="overflow-hidden rounded-lg border border-line">
                <div className="relative aspect-[3/4] bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt="" className="h-full w-full object-cover" />
                  <button onClick={() => removePending(p.id)} aria-label="Quitar" className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1 text-white"><X className="size-3.5" /></button>
                </div>
                <select
                  value={p.angle}
                  onChange={(e) => setPending((list) => list.map((q) => (q.id === p.id ? { ...q, angle: e.target.value } : q)))}
                  aria-label="Vista"
                  className="h-9 w-full border-0 border-t border-line bg-transparent px-2 text-[12.5px] text-ink"
                >
                  {ANGLES.map((a) => <option key={a}>{a}</option>)}
                </select>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <GhostButton onClick={() => { pending.forEach((p) => URL.revokeObjectURL(p.preview)); setPending([]); setUploading(false); }}>Cancelar</GhostButton>
            <GhostButton onClick={() => fileInput.current?.click()}>Agregar más</GhostButton>
            <GoldButton onClick={save} disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />} Guardar {pending.length} {pending.length === 1 ? "foto" : "fotos"}
            </GoldButton>
          </div>
        </div>
      )}

      {error && <p role="alert" className="text-[13px] text-danger">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {[{ key: "all" as const, label: "Todas" }, ...STAGES].map((s) => {
          const n = s.key === "all" ? active?.length : active?.filter((p) => p.stage === s.key).length;
          return (
            <button
              key={s.key}
              onClick={() => setFilter(s.key)}
              className={clsx("rounded-full border px-3 py-1.5 text-[12.5px]", filter === s.key ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-line text-graphite")}
            >
              {s.label} <span className="tabular text-stone">{n}</span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-4 py-12 text-center text-[13.5px] text-stone">
          {consent.data ? "Aún no hay fotografías. Use «Tomar foto» o «Subir desde el equipo»." : "Sin fotografías."}
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((p) => (
            <li key={p.id}>
              <button onClick={() => setOpen(p)} className="group block w-full overflow-hidden rounded-xl border border-line text-left hover:border-gold-500/60">
                <div className="aspect-[3/4] bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {urls[p.id] && <img src={urls[p.id]} alt={`${stageLabel(p.stage)} · ${p.angle}`} className="h-full w-full object-cover transition group-hover:scale-[1.02]" />}
                </div>
                <div className="px-2.5 py-2">
                  <p className="truncate text-[12.5px] font-medium text-ink">{p.angle}</p>
                  <p className="truncate text-[11.5px] text-stone">{stageLabel(p.stage)} · {fdate(p.takenAt)}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && <Portal><Lightbox photo={open} url={urls[open.id]} onClose={() => setOpen(null)} onVoided={() => { setOpen(null); flash("Foto anulada"); }} /></Portal>}
      {compare && active && <Portal><Comparator patient={patient} photos={active} urls={urls} onClose={() => setCompare(false)} /></Portal>}
      <Toast message={toast} />
    </div>
  );
}

function Lightbox({ photo, url, onClose, onVoided }: { photo: ClinicalPhoto; url?: string; onClose: () => void; onVoided: () => void }) {
  const [voiding, setVoiding] = useState(false);
  const [reason, setReason] = useState("");
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/90 backdrop-blur" role="dialog" aria-modal="true" aria-label="Fotografía">
      <div className="flex items-center gap-3 px-4 py-3 text-white">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-medium">{photo.angle} · {stageLabel(photo.stage)}</p>
          <p className="truncate text-[12px] text-white/60">{fdate(photo.takenAt)}{photo.procedure ? ` · ${photo.procedure}` : ""}{photo.note ? ` · ${photo.note}` : ""}</p>
        </div>
        {!voiding && (
          <button onClick={() => setVoiding(true)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[12.5px] text-white/70 hover:bg-white/10 hover:text-white">
            <Trash2 className="size-4" /> Anular
          </button>
        )}
        <button onClick={onClose} aria-label="Cerrar" className="rounded-lg p-2 hover:bg-white/10"><X className="size-5" /></button>
      </div>
      {voiding && (
        <div className="mx-4 mb-3 flex flex-wrap gap-2 rounded-xl bg-white/5 p-3">
          <input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo (ej.: foto duplicada o desenfocada)" className={inputCls(false, "h-9 min-w-[220px] flex-1")} />
          <GhostButton className="h-9" onClick={() => setVoiding(false)}>Cancelar</GhostButton>
          <GoldButton
            className="h-9"
            disabled={reason.trim().length < 3}
            onClick={async () => {
              await voidPhoto(photo.id, reason.trim());
              onVoided();
            }}
          >
            Anular foto
          </GoldButton>
        </div>
      )}
      <div className="grid min-h-0 flex-1 place-items-center p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url && <img src={url} alt="" className="max-h-full max-w-full rounded-lg object-contain" />}
      </div>
    </div>
  );
}

function Comparator({ patient, photos, urls, onClose }: { patient: PatientInfo; photos: ClinicalPhoto[]; urls: Record<string, string>; onClose: () => void }) {
  const pre = photos.filter((p) => p.stage === "pre");
  const post = photos.filter((p) => p.stage === "post");
  const [beforeId, setBeforeId] = useState(pre[0]?.id);
  const before = pre.find((p) => p.id === beforeId) ?? pre[0];
  const matching = post.filter((p) => p.angle === before?.angle);
  const [afterId, setAfterId] = useState((matching.at(-1) ?? post.at(-1))?.id);
  const after = post.find((p) => p.id === afterId) ?? post.at(-1);
  const [pos, setPos] = useState(50);
  const [mode, setMode] = useState<"slider" | "side">("side");

  const exportJpg = async () => {
    if (!before || !after) return;
    const [a, b] = await Promise.all([createImageBitmap(before.blob), createImageBitmap(after.blob)]);
    const H = 1400;
    const wa = Math.round((a.width / a.height) * H);
    const wb = Math.round((b.width / b.height) * H);
    const pad = 40;
    const head = 120;
    const c = document.createElement("canvas");
    c.width = wa + wb + pad * 3;
    c.height = H + head + pad;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#0b1626";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(a, pad, head, wa, H);
    ctx.drawImage(b, pad * 2 + wa, head, wb, H);
    ctx.fillStyle = "#d9b977";
    ctx.font = "600 44px Georgia, serif";
    ctx.fillText(`Antes · ${fdate(before.takenAt)}`, pad, 80);
    ctx.fillText(`Después · ${fdate(after.takenAt)}`, pad * 2 + wa, 80);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.9));
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Comparacion ${fullName(patient)} ${before.angle}.jpg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  };

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#050b15]/95 backdrop-blur" role="dialog" aria-modal="true" aria-label="Comparar antes y después">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-3">
        <p className="mr-auto font-serif text-[20px] font-semibold text-ink">Antes / después · {fullName(patient)}</p>
        <div className="flex rounded-lg border border-line p-0.5 text-[12.5px]">
          {(["side", "slider"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={clsx("rounded-md px-3 py-1.5", mode === m ? "bg-gold-500 text-navy-950" : "text-graphite")}>
              {m === "side" ? "Lado a lado" : "Deslizador"}
            </button>
          ))}
        </div>
        <GhostButton className="h-9" onClick={exportJpg}><Download className="size-4" /> Exportar imagen</GhostButton>
        <button onClick={onClose} aria-label="Cerrar" className="rounded-lg p-2 text-stone hover:text-ink"><X className="size-5" /></button>
      </div>
      <div className="grid gap-3 px-4 py-3 sm:grid-cols-2">
        <select value={before?.id} onChange={(e) => setBeforeId(e.target.value)} className={inputCls()} aria-label="Foto de antes">
          {pre.map((p) => <option key={p.id} value={p.id}>Antes · {p.angle} · {fdate(p.takenAt)}</option>)}
        </select>
        <select value={after?.id} onChange={(e) => setAfterId(e.target.value)} className={inputCls()} aria-label="Foto de después">
          {post.map((p) => <option key={p.id} value={p.id}>Después · {p.angle} · {fdate(p.takenAt)}</option>)}
        </select>
      </div>
      <div className="min-h-0 flex-1 p-4">
        {before && after && mode === "side" && (
          <div className="grid h-full grid-cols-2 gap-3">
            {[before, after].map((p, i) => (
              <figure key={p.id} className="flex min-h-0 flex-col">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urls[p.id]} alt="" className="min-h-0 flex-1 rounded-lg object-contain" />
                <figcaption className="mt-2 text-center text-[13px] text-gold-300">{i === 0 ? "Antes" : "Después"} · {fdate(p.takenAt)}</figcaption>
              </figure>
            ))}
          </div>
        )}
        {before && after && mode === "slider" && (
          <div className="relative mx-auto h-full max-w-3xl select-none overflow-hidden rounded-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urls[after.id]} alt="Después" className="absolute inset-0 h-full w-full object-contain" />
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={urls[before.id]} alt="Antes" className="h-full w-full object-contain" />
            </div>
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-gold-300" style={{ left: `${pos}%` }} />
            <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Deslizar entre antes y después" className="absolute inset-x-6 bottom-4 accent-[#d9b977]" />
            <span className="absolute left-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-[12px] text-white">Antes</span>
            <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-[12px] text-white">Después</span>
          </div>
        )}
      </div>
    </div>
  );
}
