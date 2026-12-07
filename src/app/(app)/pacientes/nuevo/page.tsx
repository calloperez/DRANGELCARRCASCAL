import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/ui/primitives";
import { NewPatientForm } from "./NewPatientForm";

export const metadata: Metadata = { title: "Nuevo paciente" };

export default function NewPatientPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/pacientes" className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-stone hover:text-ink">
        <ArrowLeft className="size-4" /> Pacientes
      </Link>
      <PageHeader title="Nuevo paciente" subtitle="Los datos se guardan en este dispositivo; la edad se calcula automáticamente" />
      <NewPatientForm />
    </div>
  );
}
