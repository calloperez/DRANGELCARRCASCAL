import clsx from "clsx";
import { CheckCircle2 } from "lucide-react";
import { NAV_ITEMS } from "@/lib/navigation";
import { MODULE_PLANS } from "@/lib/modulePlans";
import { Badge, Card, CardHeader, PageHeader } from "@/components/ui/primitives";

/**
 * Cabecera y alcance de un módulo cuya fase aún no está construida.
 * `children` muestra la vista previa con datos sintéticos que ya existe.
 */
export function ModuleOverview({ href, children }: { href: string; children?: React.ReactNode }) {
  const item = NAV_ITEMS.find((i) => i.href === href)!;
  const Icon = item.icon;
  const plan = MODULE_PLANS[href] ?? [];

  return (
    <>
      <PageHeader title={item.label} subtitle={item.description} actions={<Badge tone="navy">Se habilita en la Fase {item.phase}</Badge>} />
      <div className={clsx("grid gap-6", !children && "lg:grid-cols-[minmax(0,1fr)_340px]")}>
        <div className="min-w-0">
          {children ?? (
            <Card className="grid place-items-center px-6 py-16 text-center">
              <span className="grid size-14 place-items-center rounded-2xl bg-navy-950 text-gold-300">
                <Icon className="size-6" strokeWidth={1.5} />
              </span>
              <h2 className="mt-4 font-serif text-2xl font-semibold text-navy-950">Módulo en construcción</h2>
              <p className="mt-1 max-w-sm text-[13.5px] text-stone">
                La navegación y la estructura ya están listas. Las funciones se conectan a la base de datos en la Fase {item.phase}.
              </p>
            </Card>
          )}
        </div>
        <Card className={clsx("self-start", children && "[&_ul]:grid [&_ul]:gap-x-6 [&_ul]:sm:grid-cols-2 [&_ul]:space-y-0 [&_ul]:gap-y-3")}>
          <CardHeader title="Qué incluirá" />
          <ul className="space-y-3 px-5 py-4">
            {plan.map((p) => (
              <li key={p} className="flex gap-2.5 text-[13px] text-graphite">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-gold-500" strokeWidth={1.75} />
                {p}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
