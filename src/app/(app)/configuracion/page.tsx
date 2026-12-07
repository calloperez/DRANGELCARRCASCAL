import type { Metadata } from "next";
import { ModuleOverview } from "@/components/modules/ModuleOverview";

export const metadata: Metadata = { title: "Configuración" };

export default function Page() {
  return <ModuleOverview href="/configuracion" />;
}
