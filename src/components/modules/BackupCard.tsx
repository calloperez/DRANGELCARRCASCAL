"use client";

import { useRef, useState } from "react";
import { openDB } from "idb";
import { DatabaseBackup, Download, Loader2, Upload } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/primitives";
import { GhostButton, GoldButton } from "@/components/ui/form";

const STORES = ["patients", "recordVersions", "recordDrafts", "notes", "consents", "photos", "audit"] as const;

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(b);
  });

/** Copia de seguridad completa del almacenamiento del dispositivo (incluye fotos). */
export function BackupCard() {
  const [busy, setBusy] = useState<"export" | "import" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const exportAll = async () => {
    setBusy("export");
    setMsg(null);
    const d = await openDB("plastic-surgery-pro", 1);
    const out: Record<string, unknown[]> = {};
    for (const s of STORES) {
      const rows = (await d.getAll(s)) as Record<string, unknown>[];
      out[s] = await Promise.all(rows.map(async (r) => (r.blob instanceof Blob ? { ...r, blob: await blobToDataUrl(r.blob) } : r)));
    }
    const file = new Blob([JSON.stringify({ app: "plastic-surgery-pro", version: 1, exportedAt: new Date().toISOString(), data: out })], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = `Respaldo Plastic Surgery Pro ${new Date().toLocaleDateString("en-CA")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    const n = (out.patients?.length ?? 0) + " pacientes, " + (out.photos?.length ?? 0) + " fotos";
    setMsg(`Respaldo descargado (${n}). Guárdelo en un lugar seguro: contiene datos clínicos.`);
    setBusy(null);
  };

  const importAll = async (f: File) => {
    setBusy("import");
    setMsg(null);
    try {
      const json = JSON.parse(await f.text());
      if (json.app !== "plastic-surgery-pro") throw new Error("El archivo no es un respaldo de Plastic Surgery Pro.");
      const d = await openDB("plastic-surgery-pro", 1);
      let count = 0;
      for (const s of STORES) {
        for (const r of (json.data[s] ?? []) as Record<string, unknown>[]) {
          const row = typeof r.blob === "string" ? { ...r, blob: await (await fetch(r.blob as string)).blob() } : r;
          await d.put(s, row);
          count++;
        }
      }
      setMsg(`Respaldo restaurado: ${count} registros. Recargue la página para verlos.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "No se pudo leer el respaldo.");
    }
    setBusy(null);
  };

  return (
    <Card>
      <CardHeader title="Copia de seguridad" subtitle="Los datos clínicos se guardan en este dispositivo: descargue un respaldo con frecuencia" />
      <div className="flex flex-wrap items-center gap-3 px-5 py-5">
        <DatabaseBackup className="size-5 text-gold-300" />
        <GoldButton onClick={exportAll} disabled={!!busy}>
          {busy === "export" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} Descargar respaldo
        </GoldButton>
        <GhostButton onClick={() => input.current?.click()} disabled={!!busy}>
          {busy === "import" ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Restaurar respaldo
        </GhostButton>
        <input ref={input} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && importAll(e.target.files[0])} />
        {msg && <p role="status" className="basis-full text-[13px] text-graphite">{msg}</p>}
      </div>
    </Card>
  );
}
