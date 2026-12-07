import type { Metadata } from "next";
import Link from "next/link";
import { Camera, Lock, ShieldCheck } from "lucide-react";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { Badge, Card } from "@/components/ui/primitives";
import { StatRow } from "@/components/ui/DataTable";
import { getDemoData } from "@/lib/demo/data";
import { patientNames } from "@/lib/demo/helpers";
import { formatDate, initials } from "@/lib/format";

export const metadata: Metadata = { title: "Fotografías" };

/** Conteo determinista por paciente (la demo no incluye imágenes reales). */
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export default function FotografiasPage() {
  const data = getDemoData();
  const name = patientNames(data);
  const byId = new Map(data.patients.map((p) => [p.id, p]));
  const doneFollowups = new Map<string, number>();
  data.followups.filter((f) => f.done).forEach((f) => doneFollowups.set(f.surgeryId, (doneFollowups.get(f.surgeryId) ?? 0) + 1));

  const albums = data.surgeries
    .filter((s) => s.status === "realizada" && s.date.getTime() < data.today.getTime() - 20 * 86_400_000)
    .reverse()
    .slice(0, 24)
    .map((s) => {
      const h = hash(s.id);
      const pre = 6;
      const post = (doneFollowups.get(s.id) ?? 0) * 4;
      return { s, pre, post, ads: h % 3 === 0 };
    });
  const total = albums.reduce((n, a) => n + a.pre + a.post, 0);

  return (
    <ModuleOverview href="/fotografias" subtitle="Galerías por paciente y procedimiento, con comparación antes / después">
      <StatRow
        items={[
          { label: "Galerías", value: String(albums.length) },
          { label: "Fotografías", value: String(total) },
          { label: "Con autorización publicitaria", value: String(albums.filter((a) => a.ads).length) },
          { label: "Almacenamiento", value: "Privado" },
        ]}
      />
      <div className="flex items-start gap-3 rounded-[var(--radius-card)] border border-gold-500/25 bg-gold-500/[0.06] px-5 py-4 text-[13px] text-graphite">
        <Lock className="mt-0.5 size-4 shrink-0 text-gold-300" />
        Las fotografías clínicas se guardan cifradas y solo se abren con enlaces temporales para el personal clínico. En esta demostración no se muestran imágenes de pacientes.
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {albums.map(({ s, pre, post, ads }) => {
          const p = byId.get(s.patientId)!;
          return (
            <Card key={s.id} className="overflow-hidden">
              <Link href={`/pacientes/${s.patientId}?tab=fotos`} className="block">
                <div className="grid grid-cols-2 gap-px bg-line">
                  {["Antes", "Después"].map((l) => (
                    <div key={l} className="relative grid aspect-[4/5] place-items-center bg-gradient-to-b from-[#13233b] to-[#0a1424]">
                      <span className="font-serif text-[34px] font-semibold text-gold-300/30">{initials(p.firstName, p.lastName)}</span>
                      <Camera className="absolute right-2.5 top-2.5 size-4 text-stone/60" />
                      <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/40 px-2 py-0.5 text-[11px] text-graphite backdrop-blur">{l}</span>
                    </div>
                  ))}
                </div>
                <div className="px-4 py-3.5">
                  <p className="truncate text-[14px] font-medium text-ink">{name(s.patientId)}</p>
                  <p className="truncate text-[12px] text-stone">{s.procedures.join(" + ")} · {formatDate(s.date, { day: "numeric", month: "short", year: "numeric" })}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span className="tabular text-[12px] text-graphite">{pre} pre · {post} post</span>
                    <Badge tone="success"><ShieldCheck className="size-3" /> Uso clínico</Badge>
                    {ads && <Badge tone="gold">Uso publicitario</Badge>}
                  </div>
                </div>
              </Link>
            </Card>
          );
        })}
      </div>
    </ModuleOverview>
  );
}
