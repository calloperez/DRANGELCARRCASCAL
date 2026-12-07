import type { Metadata } from "next";
import { ModuleOverview } from "@/components/modules/ModuleOverview";

export const metadata: Metadata = { title: "Cirugías" };

export default function Page() {
  return <ModuleOverview href="/cirugias" />;
}
