import { NAV_ITEMS } from "@/lib/navigation";
import { PageHeader } from "@/components/ui/primitives";

/** Encabezado estándar de un módulo (título y descripción del menú) + contenido. */
export function ModuleOverview({
  href,
  subtitle,
  actions,
  children,
}: {
  href: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const item = NAV_ITEMS.find((i) => i.href === href)!;
  return (
    <>
      <PageHeader title={item.label} subtitle={subtitle ?? item.description} actions={actions} />
      <div className="space-y-6">{children}</div>
    </>
  );
}
