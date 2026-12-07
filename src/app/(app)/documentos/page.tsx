import type { Metadata } from "next";
import { FileCheck2, FileHeart, FileText, FlaskConical, Pill, ScrollText, ClipboardCheck, Stethoscope, Camera } from "lucide-react";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { Badge, Card, CardHeader } from "@/components/ui/primitives";
import { DataTable } from "@/components/ui/DataTable";
import { getDemoData } from "@/lib/demo/data";
import { patientNames } from "@/lib/demo/helpers";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Documentos" };

const TEMPLATES = [
  { icon: FileCheck2, name: "Consentimiento informado quirúrgico", detail: "Una versión por procedimiento, con riesgos específicos" },
  { icon: Camera, name: "Consentimiento de fotografía clínica", detail: "Uso clínico y autorización publicitaria por separado" },
  { icon: ClipboardCheck, name: "Indicaciones preoperatorias", detail: "Ayuno, suspensión de medicamentos, qué llevar" },
  { icon: FileHeart, name: "Indicaciones postoperatorias", detail: "Cuidados, prenda de compresión, signos de alarma" },
  { icon: FlaskConical, name: "Orden de exámenes prequirúrgicos", detail: "Hemograma, coagulación, glicemia, EKG y valoraciones" },
  { icon: Pill, name: "Fórmula médica", detail: "Analgesia, antibiótico y tromboprofilaxis" },
  { icon: Stethoscope, name: "Informe quirúrgico", detail: "Descripción operatoria, hallazgos y conducta" },
  { icon: ScrollText, name: "Certificado e incapacidad médica", detail: "Con días de incapacidad y diagnóstico" },
];

export default function DocumentosPage() {
  const data = getDemoData();
  const name = patientNames(data);
  const docs = data.surgeries
    .filter((s) => s.status !== "cancelada")
    .flatMap((s) => {
      const signedAt = new Date(s.date.getTime() - 3 * 86_400_000);
      const list = [{ id: `${s.id}-ci`, patientId: s.patientId, kind: `Consentimiento informado · ${s.procedures[0]}`, date: signedAt, signed: s.checklistDone >= 6 }];
      if (s.status === "realizada") list.push({ id: `${s.id}-iq`, patientId: s.patientId, kind: "Informe quirúrgico", date: s.date, signed: true });
      return list;
    })
    .filter((d) => d.date <= new Date())
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <ModuleOverview href="/documentos" subtitle="Plantillas con la marca del consultorio y firma electrónica con trazabilidad">
      <Card>
        <CardHeader title="Plantillas" subtitle={`${TEMPLATES.length} plantillas editables`} />
        <ul className="grid gap-px bg-line sm:grid-cols-2 xl:grid-cols-4">
          {TEMPLATES.map((t) => (
            <li key={t.name} className="flex gap-3 bg-surface/90 px-5 py-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-gold-500/10 text-gold-300">
                <t.icon className="size-[18px]" strokeWidth={1.6} />
              </span>
              <span className="min-w-0">
                <span className="block text-[13.5px] font-medium text-ink">{t.name}</span>
                <span className="mt-0.5 block text-[12px] leading-snug text-stone">{t.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <CardHeader title="Documentos recientes" />
        <DataTable
          rows={docs.slice(0, 20)}
          rowKey={(d) => d.id}
          rowHref={(d) => `/pacientes/${d.patientId}?tab=consentimientos`}
          columns={[
            { header: "Paciente", cell: (d) => name(d.patientId) },
            { header: "Documento", cell: (d) => <span className="inline-flex items-center gap-2 text-graphite"><FileText className="size-4 text-stone" />{d.kind}</span> },
            { header: "Fecha", cell: (d) => <span className="text-stone">{formatDate(d.date, { day: "numeric", month: "short", year: "numeric" })}</span>, hideOnMobile: true },
            { header: "Firma", cell: (d) => (d.signed ? <Badge tone="success">Firmado</Badge> : <Badge tone="gold">Pendiente de firma</Badge>), align: "right" },
          ]}
        />
      </Card>
    </ModuleOverview>
  );
}
