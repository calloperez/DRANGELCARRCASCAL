import type { Metadata } from "next";
import { Clock, Lock, ShieldCheck, Timer } from "lucide-react";
import { ModuleOverview } from "@/components/modules/ModuleOverview";
import { BackupCard } from "@/components/modules/BackupCard";
import { Badge, Card, CardHeader } from "@/components/ui/primitives";
import { DataTable } from "@/components/ui/DataTable";
import { PROCEDURES } from "@/lib/demo/data";
import { IDLE_MINUTES } from "@/lib/security";

export const metadata: Metadata = { title: "Configuración" };

const USERS = [
  { name: "Dr. Ángel Carrascal", role: "Cirujano · administrador", access: "Acceso total, firma historias clínicas", mfa: true },
  { name: "Asistente clínica", role: "Asistente médico", access: "Historia clínica, fotos y seguimiento", mfa: true },
  { name: "Secretaría", role: "Secretaria", access: "Agenda, pacientes, presupuestos y pagos", mfa: false },
  { name: "Contabilidad", role: "Contabilidad", access: "Presupuestos, pagos y reportes", mfa: false },
];

export default function ConfiguracionPage() {
  return (
    <ModuleOverview href="/configuracion" subtitle="Consultorio, equipo, seguridad y catálogos">
      <BackupCard />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Consultorio" />
          <dl className="grid gap-x-6 gap-y-4 px-5 py-5 text-[13.5px] sm:grid-cols-2">
            {[
              ["Nombre", "Dr. Ángel Carrascal · Cirugía plástica"],
              ["Ciudad", "Valledupar, Cesar"],
              ["Zona horaria", "Colombia (UTC−5)"],
              ["Moneda", "Peso colombiano (COP)"],
            ].map(([k, v]) => (
              <div key={k}><dt className="text-[12px] text-stone">{k}</dt><dd className="mt-0.5 text-ink">{v}</dd></div>
            ))}
          </dl>
        </Card>
        <Card>
          <CardHeader title="Seguridad" />
          <ul className="divide-y divide-line">
            {[
              { icon: Timer, t: "Cierre de sesión por inactividad", v: `${IDLE_MINUTES} minutos` },
              { icon: ShieldCheck, t: "Verificación en dos pasos", v: "Obligatoria para personal clínico" },
              { icon: Lock, t: "Fotografías clínicas", v: "Almacenamiento privado y cifrado" },
              { icon: Clock, t: "Registro de auditoría", v: "Cada acceso y cambio queda registrado" },
            ].map(({ icon: I, t, v }) => (
              <li key={t} className="flex items-center gap-3 px-5 py-3.5">
                <I className="size-4 shrink-0 text-gold-300" />
                <span className="flex-1 text-[13.5px] text-graphite">{t}</span>
                <span className="text-right text-[12.5px] text-stone">{v}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card>
        <CardHeader title="Equipo y permisos" subtitle="Cada rol ve solo lo que necesita" />
        <DataTable
          rows={USERS}
          rowKey={(u) => u.name}
          columns={[
            { header: "Usuario", cell: (u) => <span className="font-medium text-ink">{u.name}</span> },
            { header: "Rol", cell: (u) => <Badge tone="gold">{u.role}</Badge> },
            { header: "Acceso", cell: (u) => <span className="text-stone">{u.access}</span>, hideOnMobile: true },
            { header: "Dos pasos", cell: (u) => (u.mfa ? <Badge tone="success">Activa</Badge> : <Badge>Opcional</Badge>), align: "right" },
          ]}
        />
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Procedimientos" subtitle="Catálogo usado en cirugías y presupuestos" />
          <ul className="flex flex-wrap gap-2 px-5 py-5">
            {PROCEDURES.map((p) => <li key={p}><Badge tone="neutral">{p}</Badge></li>)}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Reservas en línea" subtitle="Horario que ven los pacientes en la página de reservas" />
          <dl className="space-y-3 px-5 py-5 text-[13.5px]">
            <div className="flex justify-between"><dt className="text-stone">Lunes a viernes</dt><dd className="text-ink">8:00 a. m. – 12:00 m · 2:00 – 6:00 p. m.</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Sábados</dt><dd className="text-ink">8:00 a. m. – 12:00 m</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Anticipación mínima</dt><dd className="text-ink">2 horas</dd></div>
            <div className="flex justify-between"><dt className="text-stone">Días de cirugía</dt><dd className="text-ink">Mañana bloqueada automáticamente</dd></div>
          </dl>
        </Card>
      </div>
    </ModuleOverview>
  );
}
