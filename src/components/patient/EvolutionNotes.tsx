"use client";

import { useState } from "react";
import { Loader2, NotebookPen } from "lucide-react";
import { addNote, listNotes, voidNote } from "@/lib/store/db";
import { useLive } from "@/lib/store/useLive";
import { GhostButton, GoldButton, inputCls } from "@/components/ui/form";

const TZ = "America/Bogota";
const stamp = (iso: string) => new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: TZ });

/** Evolución clínica: notas con autor y hora; no se borran, se anulan con motivo. */
export function EvolutionNotes({ patientId }: { patientId: string }) {
  const notes = useLive(() => listNotes(patientId), ["notes"], [patientId]);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [voiding, setVoiding] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const save = async () => {
    if (text.trim().length < 3) return;
    setSaving(true);
    await addNote(patientId, text.trim());
    setText("");
    setSaving(false);
  };

  return (
    <section>
      <h3 className="mb-3 flex items-center gap-2 border-b border-line pb-2 font-serif text-[22px] font-semibold text-ink">
        <NotebookPen className="size-5 text-gold-300" /> Evolución clínica
      </h3>
      <div className="rounded-xl border border-line p-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder="Nueva nota de evolución: hallazgos, conducta, indicaciones…"
          aria-label="Nueva nota de evolución"
          className={inputCls(false, "h-auto border-0 bg-transparent py-2 focus:border-0")}
        />
        <div className="flex justify-end">
          <GoldButton onClick={save} disabled={saving || text.trim().length < 3}>
            {saving && <Loader2 className="size-4 animate-spin" />} Guardar nota
          </GoldButton>
        </div>
      </div>
      <ul className="mt-4 space-y-3">
        {notes.data?.map((n) => (
          <li key={n.id} className="rounded-xl border border-line px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-stone">
              <span>{n.author} · {stamp(n.createdAt)}</span>
              {!n.voidedAt && voiding !== n.id && (
                <button onClick={() => { setVoiding(n.id); setReason(""); }} className="text-stone hover:text-danger">Anular</button>
              )}
            </div>
            <p className={`mt-1.5 whitespace-pre-line text-[14px] ${n.voidedAt ? "text-stone line-through" : "text-ink"}`}>{n.text}</p>
            {n.voidedAt && <p className="mt-1 text-[12px] text-danger">Anulada el {stamp(n.voidedAt)}: {n.voidReason}</p>}
            {voiding === n.id && (
              <div className="mt-3 flex flex-wrap gap-2">
                <input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Motivo de la anulación" className={inputCls(false, "h-9 min-w-[200px] flex-1")} />
                <GhostButton className="h-9" onClick={() => setVoiding(null)}>Cancelar</GhostButton>
                <GoldButton
                  className="h-9"
                  disabled={reason.trim().length < 3}
                  onClick={async () => {
                    await voidNote(n.id, reason.trim());
                    setVoiding(null);
                  }}
                >
                  Anular nota
                </GoldButton>
              </div>
            )}
          </li>
        ))}
        {notes.data?.length === 0 && <li className="py-4 text-center text-[13px] text-stone">Sin notas de evolución.</li>}
      </ul>
    </section>
  );
}
