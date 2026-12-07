"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import clsx from "clsx";
import { AlertTriangle, ArrowLeft, Loader2, MessageCircle } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import { getLocalPatient, listConsents, listPhotos, listRecordVersions } from "@/lib/store/db";
import { useLive } from "@/lib/store/useLive";
import { ageOf, fullName, type PatientExtras, type PatientInfo } from "@/lib/patient";
import { formatCOP } from "@/lib/format";
import { ClinicalRecordTab } from "./ClinicalRecordTab";
import { ConsentsTab } from "./ConsentsTab";
import { PhotosTab } from "./PhotosTab";

const TABS = [
  { key: "info", label: "Información personal" },
  { key: "historia", label: "Historia clínica" },
  { key: "consultas", label: "Consultas" },
  { key: "procedimientos", label: "Procedimientos" },
  { key: "fotos", label: "Fotografías" },
  { key: "presupuestos", label: "Presupuestos" },
  { key: "pagos", label: "Pagos" },
  { key: "consentimientos", label: "Consentimientos" },
  { key: "seguimiento", label: "Seguimiento postoperatorio" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const TZ = "America/Bogota";
const fdate = (iso: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(iso.length === 10 ? iso + "T12:00:00" : iso).toLocaleDateString("es-CO", { ...o, timeZone: TZ });

export function PatientView(props: { id: string; demoPatient?: PatientInfo; extras?: PatientExtras }) {
  return (
    <Suspense fallback={<Loading />}>
      <Inner {...props} />
    </Suspense>
  );
}

function Loading() {
  return (
    <div className="grid place-items-center py-24 text-stone">
      <Loader2 className="size-6 animate-spin" />
    </div>
  );
}

function Inner({ id, demoPatient, extras }: { id: string; demoPatient?: PatientInfo; extras?: PatientExtras }) {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const tab = (TABS.find((t) => t.key === search.get("tab"))?.key ?? "info") as TabKey;

  const local = useLive(async () => (demoPatient ? null : (await getLocalPatient(id)) ?? null), ["patients"], [id]);
  const versions = useLive(() => listRecordVersions(id), ["recordVersions"], [id]);
  const consents = useLive(() => listConsents(id), ["consents"], [id]);
  const photos = useLive(() => listPhotos(id), ["photos"], [id]);

  const patient: PatientInfo | null | undefined = demoPatient ?? (local.data === undefined ? undefined : local.data ? { ...local.data, demo: false } : null);
  if (patient === undefined) return <Loading />;
  if (patient === null)
    return (
      <Card className="mx-auto max-w-lg p-8 text-center">
        <p className="font-serif text-2xl text-ink">Paciente no encontrado</p>
        <p className="mt-2 text-[13.5px] text-stone">Este expediente no existe en este dispositivo.</p>
        <Link href="/pacientes" className="mt-5 inline-block text-[13.5px] font-medium text-gold-300">Volver a pacientes</Link>
      </Card>
    );

  const last = versions.data?.at(-1)?.content as Record<string, string> | undefined;
  const allergies = last?.allergies?.trim();
  const ex: PatientExtras = extras ?? { appointments: [], surgeries: [], budgets: [], payments: [], followups: [] };
  const counts: Partial<Record<TabKey, number>> = {
    historia: versions.data?.length,
    fotos: photos.data?.filter((p) => !p.voidedAt).length,
    consentimientos: consents.data?.filter((c) => !c.voidedAt).length,
  };
  const go = (k: TabKey) => router.replace(`${pathname}?tab=${k}`, { scroll: false });

  const field = (label: string, value?: string) => (
    <div>
      <dt className="text-[12px] text-stone">{label}</dt>
      <dd className="mt-1 text-[14px] text-ink">{value || "—"}</dd>
    </div>
  );

  return (
    <>
      <Link href="/pacientes" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-stone hover:text-ink">
        <ArrowLeft className="size-4" /> Pacientes
      </Link>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-5 border-b border-line bg-gradient-to-br from-[#13233b]/80 to-transparent px-5 py-6 sm:flex-row sm:items-center sm:px-6">
          <span className="grid size-16 shrink-0 place-items-center rounded-full border border-gold-500/60 font-serif text-2xl font-semibold text-gold-300">
            {patient.firstName[0]}
            {patient.lastName[0]}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-[30px] font-semibold leading-tight text-ink">{fullName(patient)}</h1>
            <p className="mt-1 text-[13px] text-stone">
              {ageOf(patient.birthDate)} años · {patient.sex === "M" ? "Masculino" : patient.sex === "F" ? "Femenino" : ""} · {patient.docType} {patient.docNumber}
              {patient.city ? ` · ${patient.city}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {patient.stageLabel && <Badge tone="gold">{patient.stageLabel}</Badge>}
              {allergies ? (
                /^(niega|ninguna|no refiere|nkda)/i.test(allergies) ? (
                  <Badge tone="success">Sin alergias conocidas</Badge>
                ) : (
                  <Badge tone="danger"><AlertTriangle className="size-3" /> Alergias: {allergies}</Badge>
                )
              ) : (
                <Badge tone="neutral">Alergias sin registrar</Badge>
              )}
              {!patient.demo && <Badge tone="neutral">Registrado en este dispositivo</Badge>}
            </div>
          </div>
          <a
            href={`https://wa.me/${(patient.whatsapp || patient.phone).replace(/\D/g, "").replace(/^(?!57)(?=3\d{9}$)/, "57")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 self-start rounded-lg bg-gold-500 px-4 text-[13px] font-semibold text-navy-950 hover:bg-gold-300 sm:self-center"
          >
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        </div>

        <nav aria-label="Secciones del expediente" className="flex gap-1 overflow-x-auto border-b border-line px-3 [scrollbar-width:none]">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => go(t.key)}
              aria-current={t.key === tab ? "page" : undefined}
              className={clsx(
                "inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-[13px] transition-colors",
                t.key === tab ? "border-gold-500 font-medium text-ink" : "border-transparent text-stone hover:text-ink",
              )}
            >
              {t.label}
              {counts[t.key] ? <span className="tabular rounded-full bg-white/[0.07] px-1.5 text-[11px] text-graphite">{counts[t.key]}</span> : null}
            </button>
          ))}
        </nav>

        <div className="p-5 sm:p-6">
          {tab === "info" && (
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {field("Nombres y apellidos", fullName(patient))}
              {field("Documento", `${patient.docType} ${patient.docNumber}`)}
              {field("Fecha de nacimiento", `${fdate(patient.birthDate, { day: "numeric", month: "long", year: "numeric" })} (${ageOf(patient.birthDate)} años)`)}
              {field("Celular", patient.phone)}
              {field("WhatsApp", patient.whatsapp)}
              {field("Correo electrónico", patient.email)}
              {field("Dirección", patient.address)}
              {field("Ciudad", patient.city)}
              {field("Ocupación", patient.occupation)}
              {field("EPS / prepagada", patient.eps)}
              {field("Contacto de emergencia", patient.emergencyName ? `${patient.emergencyName}${patient.emergencyRelation ? ` (${patient.emergencyRelation})` : ""} · ${patient.emergencyPhone ?? ""}` : undefined)}
              {field("Primera consulta", fdate(patient.firstVisit, { day: "numeric", month: "long", year: "numeric" }))}
              {field("Fuente de captación", patient.source)}
            </dl>
          )}
          {tab === "historia" && <ClinicalRecordTab patient={patient} />}
          {tab === "fotos" && <PhotosTab patient={patient} onGoConsents={() => router.replace(`${pathname}?tab=consentimientos&nuevo=fotografia`, { scroll: false })} />}
          {tab === "consentimientos" && (
            <ConsentsTab key={search.get("nuevo") ?? "list"} patient={patient} procedures={ex.surgeries.flatMap((s) => s.procedures)} initialTemplate={search.get("nuevo") ?? undefined} />
          )}
          {tab === "consultas" && (
            <List
              empty="Sin consultas registradas."
              items={ex.appointments.map((a) => ({ id: a.id, left: `${fdate(a.start)} · ${new Date(a.start).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", timeZone: TZ })}`, mid: a.type, right: a.status }))}
            />
          )}
          {tab === "procedimientos" && (
            <List empty="Sin procedimientos programados." items={ex.surgeries.map((s) => ({ id: s.id, left: fdate(s.date), mid: `${s.procedures.join(" + ")} · ${s.center}`, right: s.status === "realizada" ? "Realizada" : "Programada" }))} />
          )}
          {tab === "presupuestos" && (
            <List empty="Sin presupuestos." items={ex.budgets.map((b) => ({ id: b.id, left: fdate(b.sentAt), mid: b.procedures.join(" + "), right: `${formatCOP(b.total)} · ${b.status}` }))} />
          )}
          {tab === "pagos" && <List empty="Sin pagos registrados." items={ex.payments.map((p) => ({ id: p.id, left: fdate(p.date), mid: "Pago", right: formatCOP(p.amount) }))} />}
          {tab === "seguimiento" && (
            <List
              empty="Sin controles postoperatorios."
              items={ex.followups.map((f) => ({ id: f.id, left: f.label, mid: `${fdate(f.due)}${f.flagNote ? ` · ${f.flagNote}` : ""}`, right: f.done ? "Realizado" : new Date(f.due) < new Date() ? "Vencido" : "Programado" }))}
            />
          )}
        </div>
      </Card>
      {patient.demo && <p className="mt-4 text-[12px] text-stone">Paciente ficticio de demostración.</p>}
    </>
  );
}

function List({ items, empty }: { items: { id: string; left: string; mid: string; right: string }[]; empty: string }) {
  if (!items.length) return <p className="py-10 text-center text-[13.5px] text-stone">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {items.map((i) => (
        <li key={i.id} className="flex flex-col gap-1 py-3 text-[13.5px] sm:flex-row sm:items-center sm:gap-4">
          <span className="tabular w-48 shrink-0 text-stone">{i.left}</span>
          <span className="flex-1 text-ink">{i.mid}</span>
          <span className="text-graphite first-letter:uppercase">{i.right}</span>
        </li>
      ))}
    </ul>
  );
}
