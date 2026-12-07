import type { Metadata } from "next";
import { ModuleOverview } from "@/components/modules/ModuleOverview";

export const metadata: Metadata = { title: "Seguimiento postoperatorio" };

export default function Page() {
  return <ModuleOverview href="/seguimiento" />;
}
