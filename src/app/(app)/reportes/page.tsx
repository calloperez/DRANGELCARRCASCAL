import type { Metadata } from "next";
import { ModuleOverview } from "@/components/modules/ModuleOverview";

export const metadata: Metadata = { title: "Reportes" };

export default function Page() {
  return <ModuleOverview href="/reportes" />;
}
