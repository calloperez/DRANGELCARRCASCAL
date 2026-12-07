import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { APPOINTMENT_TYPES, CRM_STAGES, getDemoData } from "@/lib/demo/data";
import { ageFrom, formatCOP, formatDate, formatTime, initials } from "@/lib/format";

const TABS = [
  { key: "info", label: "Información personal", phase: 3 },
  { key: "historia", label: "Historia clínica", phase: 3 },
  { key: "consultas", label: "Consultas", phase: 3 },
  { key: "procedimientos", label: "Procedimientos", phase: 4 },
  { key: "fotos", label: "Fotografías", phase: 5 },
  { key: "presupuestos", label: "Presupuestos", phase: 6 },
  { key: "pagos", label: "Pagos", phase: 6 },
  { key: "consentimientos", label: "Consentimientos", phase: 7 },
  { key: "seguimiento", label: "Seguimiento postoperatorio", phase: 5 },
  { key: "documentos", label: "Documentos adjuntos", phase: 7 },
] as const;

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = getDemoData().patients.find((x) => x.id === id);
  return { title: p ? `${p.firstName} ${p.lastName}` : "Paciente" };
}

export default async function PatientPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { tab = "info" } = await searchParams;
  const data = getDemoData();
  const p = data.patients.find((x) => x.id === id);
  if (!p) notFound();

  const stage = CRM_STAGES.find((s) => s.key === p.crmStage)?.label;
  const appts = data.appointments.filter((a) => a.patientId === p.id);
  const surgeries = data.surgeries.filter((s) => s.patientId === p.id);
  const budgets = data.budgets.filter((b) => b.patientId === p.id);
  const active = TABS.find((t) => t.key === tab) ?? TABS[0];

  const field = (label: string, value: string) => (
    <div>
      <dt className="text-[11.5px] uppercase tracking-wide text-stone">{label}</dt>
      <dd className="mt-1 text-[13.5px] text-graphite">{value}</dd>
    </div>
  );

  return (
    <>
      <Link href="/pacientes" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-stone hover:text-graphite">
        <ArrowLeft className="size-4" /> Pacientes
      </Link>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 bg-navy-950 px-6 py-6 text-white sm:flex-row sm:items-center">
          <span className="grid size-16 shrink-0 place-items-center rounded-full border border-gold-500/60 font-serif text-2xl font-semibold text-gold-300">
            {initials(p.firstName, p.lastName)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-[30px] font-semibold leading-tight">{p.firstName} {p.lastName}</h1>
            <p className="mt-1 text-[13px] text-[#aeb6c4]">
              {ageFrom(p.birthDate, data.today)} años · {p.docType} {p.docNumber} · {p.city}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {stage && <Badge tone="gold">{stage}</Badge>}
              <Badge tone="neutral">Alergias: pendiente de registrar</Badge>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://wa.me/${p.phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gold-500 px-3 text-[12.5px] font-medium text-navy-950 hover:bg-gold-300"
            >
              <MessageCircle className="size-4" /> WhatsApp
            </a>
          </div>
        </div>

        <nav aria-label="Secciones del expediente" className="flex gap-1 overflow-x-auto border-b border-line px-3">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`?tab=${t.key}`}
              scroll={false}
              aria-current={t.key === active.key ? "page" : undefined}
              className={`whitespace-nowrap border-b-2 px-3 py-3 text-[13px] ${t.key === active.key ? "border-gold-500 font-medium text-navy-950" : "border-transparent text-stone hover:text-graphite"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <div className="p-6">
          {active.key === "info" ? (
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {field("Nombre y apellido", `${p.firstName} ${p.lastName}`)}
              {field("Documento", `${p.docType} ${p.docNumber}`)}
              {field("Fecha de nacimiento", formatDate(p.birthDate, { day: "numeric", month: "long", year: "numeric" }))}
              {field("Teléfono", p.phone)}
              {field("WhatsApp", p.phone)}
              {field("Correo electrónico", p.email)}
              {field("Ciudad", p.city)}
              {field("Fecha de primera consulta", formatDate(p.firstVisit, { day: "numeric", month: "long", year: "numeric" }))}
              {field("Fuente de captación", p.source)}
            </dl>
          ) : active.key === "consultas" ? (
            <ul className="divide-y divide-line">
              {appts.map((a) => (
                <li key={a.id} className="flex items-center gap-4 py-3 text-[13px]">
                  <span className="tabular w-36 text-stone">{formatDate(a.start, { day: "2-digit", month: "short", year: "numeric" })} {formatTime(a.start)}</span>
                  <span className="flex-1">{APPOINTMENT_TYPES[a.type].label}</span>
                  <Badge>{a.status}</Badge>
                </li>
              ))}
            </ul>
          ) : active.key === "procedimientos" && surgeries.length ? (
            <ul className="divide-y divide-line">
              {surgeries.map((s) => (
                <li key={s.id} className="py-3 text-[13px]">
                  <span className="font-medium">{s.procedures.join(" + ")}</span>
                  <span className="text-stone"> · {formatDate(s.date, { day: "numeric", month: "long", year: "numeric" })} · {s.center}</span>
                </li>
              ))}
            </ul>
          ) : active.key === "presupuestos" && budgets.length ? (
            <ul className="divide-y divide-line">
              {budgets.map((b) => (
                <li key={b.id} className="flex items-center gap-4 py-3 text-[13px]">
                  <span className="flex-1">{b.procedures.join(" + ")}</span>
                  <span className="tabular font-medium">{formatCOP(b.total)}</span>
                  <Badge tone={b.status === "aceptado" ? "success" : "gold"}>{b.status}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-10 text-center">
              <p className="font-serif text-xl font-semibold text-navy-950">{active.label}</p>
              <p className="mt-1 text-[13px] text-stone">Esta sección se habilita en la Fase {active.phase}.</p>
            </div>
          )}
        </div>
      </Card>

      <p className="mt-4 text-[12px] text-stone">Paciente ficticio generado para la demostración; no corresponde a ninguna persona real.</p>
    </>
  );
}
