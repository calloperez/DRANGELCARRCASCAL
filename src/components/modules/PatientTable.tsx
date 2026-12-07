"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { ageFrom, formatDate, initials as ini, normalize } from "@/lib/format";
import { listLocalPatients } from "@/lib/store/db";
import { useLive } from "@/lib/store/useLive";

export type PatientRow = {
  id: string;
  name: string;
  initials: string;
  doc: string;
  phone: string;
  age: number;
  city: string;
  source: string;
  stage: string;
  stageKey: string;
  firstVisit: string;
  firstVisitTs: number;
};

const PAGE = 12;

export function PatientTable({ rows: demoRows, stages }: { rows: PatientRow[]; stages: { key: string; label: string }[] }) {
  const { data: local } = useLive(listLocalPatients, ["patients"]);
  const rows = useMemo<PatientRow[]>(() => {
    const mine = (local ?? []).map((p) => ({
      id: p.id,
      name: `${p.firstName} ${p.lastName}`,
      initials: ini(p.firstName, p.lastName),
      doc: `${p.docType} ${p.docNumber}`,
      phone: p.phone,
      age: ageFrom(new Date(p.birthDate + "T12:00:00")),
      city: p.city ?? "",
      source: p.source ?? "—",
      stage: "Primera consulta",
      stageKey: "consulta_realizada",
      firstVisit: formatDate(new Date(p.firstVisit + "T12:00:00"), { day: "2-digit", month: "short", year: "numeric" }),
      firstVisitTs: new Date(p.createdAt).getTime(),
    }));
    return [...mine, ...demoRows];
  }, [local, demoRows]);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const n = normalize(q);
    const digits = q.replace(/\D/g, "");
    return rows
      .filter((r) => !stage || r.stageKey === stage)
      .filter((r) => {
        if (!n) return true;
        return (
          normalize(r.name).includes(n) ||
          (digits.length >= 3 && (r.doc.replace(/\D/g, "").includes(digits) || r.phone.replace(/\D/g, "").includes(digits)))
        );
      })
      .sort((a, b) => b.firstVisitTs - a.firstVisitTs);
  }, [rows, q, stage]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const current = Math.min(page, pages - 1);
  const slice = filtered.slice(current * PAGE, current * PAGE + PAGE);

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(0); }}
            placeholder="Nombre, documento o teléfono"
            aria-label="Buscar pacientes"
            className="h-10 w-full rounded-lg border border-line bg-ivory pl-9 pr-3 text-[13.5px] focus:border-gold-500 focus:outline-none"
          />
        </div>
        <select
          value={stage}
          onChange={(e) => { setStage(e.target.value); setPage(0); }}
          aria-label="Filtrar por etapa"
          className="h-10 rounded-lg border border-line bg-ivory px-3 text-[13.5px] text-graphite focus:border-gold-500 focus:outline-none"
        >
          <option value="">Todas las etapas</option>
          {stages.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
      </div>

      {slice.length === 0 ? (
        <p className="px-5 py-12 text-center text-[13.5px] text-stone">No hay pacientes que coincidan con la búsqueda.</p>
      ) : (
        <>
        <ul className="divide-y divide-line sm:hidden">
          {slice.map((r) => (
            <li key={r.id}>
              <Link href={`/pacientes/${r.id}`} className="flex items-center gap-3 px-4 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-champagne-50 text-[12px] font-semibold text-gold-700">{r.initials}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium text-graphite">{r.name}</span>
                  <span className="block truncate text-[12px] text-stone">{r.age} años · {r.doc} · {r.city}</span>
                  <span className="mt-1 block"><Badge tone="gold">{r.stage}</Badge></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead className="bg-champagne-50/60 text-[11.5px] uppercase tracking-wide text-stone">
              <tr>
                <th className="px-5 py-2.5 font-medium">Paciente</th>
                <th className="px-3 py-2.5 font-medium">Documento</th>
                <th className="px-3 py-2.5 font-medium">Edad</th>
                <th className="px-3 py-2.5 font-medium">Teléfono</th>
                <th className="px-3 py-2.5 font-medium">Fuente</th>
                <th className="px-3 py-2.5 font-medium">Primera consulta</th>
                <th className="px-5 py-2.5 font-medium">Etapa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {slice.map((r) => (
                <tr key={r.id} className="hover:bg-ivory">
                  <td className="px-5 py-3">
                    <Link href={`/pacientes/${r.id}`} className="flex items-center gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-champagne-50 text-[11.5px] font-semibold text-gold-700">{r.initials}</span>
                      <span>
                        <span className="block font-medium text-graphite hover:text-gold-700">{r.name}</span>
                        <span className="block text-[12px] text-stone">{r.city}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="tabular px-3 py-3 text-stone">{r.doc}</td>
                  <td className="tabular px-3 py-3">{r.age}</td>
                  <td className="tabular px-3 py-3 text-stone">{r.phone}</td>
                  <td className="px-3 py-3 text-stone">{r.source}</td>
                  <td className="tabular px-3 py-3 text-stone">{r.firstVisit}</td>
                  <td className="px-5 py-3"><Badge tone="gold">{r.stage}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      <footer className="flex items-center justify-between border-t border-line px-5 py-3 text-[12.5px] text-stone">
        <span>{filtered.length} pacientes</span>
        <div className="flex items-center gap-2">
          <button onClick={() => setPage(current - 1)} disabled={current === 0} className="rounded-md p-1.5 hover:bg-champagne-50 disabled:opacity-40" aria-label="Página anterior">
            <ChevronLeft className="size-4" />
          </button>
          <span className="tabular">{current + 1} / {pages}</span>
          <button onClick={() => setPage(current + 1)} disabled={current >= pages - 1} className="rounded-md p-1.5 hover:bg-champagne-50 disabled:opacity-40" aria-label="Página siguiente">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </footer>
    </Card>
  );
}
