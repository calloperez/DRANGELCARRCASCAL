"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/primitives";
import { listLocalPatients, type RecordVersion } from "@/lib/store/db";
import { useLive } from "@/lib/store/useLive";
import { openDB } from "idb";

async function latestVersions() {
  const d = await openDB("plastic-surgery-pro", 1);
  const all = (await d.getAll("recordVersions")) as RecordVersion[];
  const byPatient = new Map<string, RecordVersion>();
  all.forEach((v) => {
    const prev = byPatient.get(v.patientId);
    if (!prev || v.version > prev.version) byPatient.set(v.patientId, v);
  });
  return [...byPatient.values()].sort((a, b) => b.signedAt.localeCompare(a.signedAt));
}

/** Historias clínicas firmadas en este dispositivo (pacientes reales). */
export function LocalRecordsCard({ demoNames }: { demoNames: Record<string, string> }) {
  const versions = useLive(latestVersions, ["recordVersions"]);
  const local = useLive(listLocalPatients, ["patients"]);
  if (!versions.data?.length) return null;
  const names = new Map<string, string>(Object.entries(demoNames));
  local.data?.forEach((p) => names.set(p.id, `${p.firstName} ${p.lastName}`));
  return (
    <Card>
      <CardHeader title="Firmadas recientemente" subtitle="Últimas versiones firmadas en este dispositivo" />
      <ul className="divide-y divide-line">
        {versions.data.slice(0, 15).map((v) => (
          <li key={v.id}>
            <Link href={`/pacientes/${v.patientId}?tab=historia`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-white/[0.025]">
              <ShieldCheck className="size-4 text-success" />
              <span className="font-medium text-ink">{names.get(v.patientId) ?? "Paciente"}</span>
              <span className="text-[12.5px] text-stone">Versión {v.version} · {String((v.content as Record<string, unknown>).diagnosis ?? "")}</span>
              <span className="ml-auto text-[12px] text-stone">{new Date(v.signedAt).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
