"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { Check, Copy, ExternalLink, Globe, MessageCircle, X } from "lucide-react";
import { BOOKING_TYPES, loadBookings, saveBookings, type BookingRequest } from "@/lib/booking";
import { Badge, Card, CardHeader } from "@/components/ui/primitives";

const TZ = "America/Bogota";
const when = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ });

/** Solicitudes de cita hechas por pacientes desde la página pública /reservar. */
export function OnlineRequests() {
  const [list, setList] = useState<BookingRequest[]>([]);
  const [copied, setCopied] = useState(false);
  const [confirmReject, setConfirmReject] = useState<string | null>(null);

  useEffect(() => {
    const load = () => setList(loadBookings());
    load();
    window.addEventListener("psp-bookings", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("psp-bookings", load);
      window.removeEventListener("storage", load);
    };
  }, []);

  const update = (id: string, status: BookingRequest["status"]) => {
    const next = loadBookings().map((b) => (b.id === id ? { ...b, status } : b));
    saveBookings(next);
    setList(next);
    setConfirmReject(null);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/reservar`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const sorted = [...list].sort((a, b) => (a.status === "pendiente" ? -1 : 1) - (b.status === "pendiente" ? -1 : 1) || a.start.localeCompare(b.start));
  const pending = list.filter((b) => b.status === "pendiente").length;

  return (
    <Card id="solicitudes">
      <CardHeader
        title="Solicitudes en línea"
        subtitle="Citas pedidas por pacientes desde la página de reservas"
        action={pending ? <Badge tone="warning">{pending} por confirmar</Badge> : undefined}
      />
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3">
        <Globe className="size-4 text-gold-300" />
        <span className="mr-auto text-[12.5px] text-stone">Comparta este enlace en Instagram, WhatsApp o su página web.</span>
        <button onClick={copyLink} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-[12.5px] text-graphite hover:border-gold-500/60">
          {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
          {copied ? "Enlace copiado" : "Copiar enlace"}
        </button>
        <a href="/reservar" target="_blank" rel="noopener" className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gold-500 px-3 text-[12.5px] font-medium text-navy-950 hover:bg-gold-300">
          Abrir página de reservas <ExternalLink className="size-3.5" />
        </a>
      </div>

      {sorted.length === 0 ? (
        <p className="px-5 py-8 text-center text-[13.5px] text-stone">
          Aún no hay solicitudes. Cuando un paciente reserve desde la página, aparecerá aquí para confirmarla.
        </p>
      ) : (
        <ul className="divide-y divide-line">
          {sorted.map((b) => {
            const t = BOOKING_TYPES.find((x) => x.key === b.type);
            const wa = `https://wa.me/${b.phone.replace(/\D/g, "").replace(/^(?!57)/, "57")}?text=${encodeURIComponent(
              `Hola ${b.firstName}, le escribimos del consultorio del Dr. Ángel Carrascal sobre su cita del ${when(b.start)}.`,
            )}`;
            return (
              <li key={b.id} className={clsx("flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center", b.status !== "pendiente" && "opacity-70")}>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-medium text-ink">{b.firstName} {b.lastName}</span>
                    {b.status === "pendiente" && <Badge tone="warning">Por confirmar</Badge>}
                    {b.status === "confirmada" && <Badge tone="success">Confirmada</Badge>}
                    {b.status === "rechazada" && <Badge tone="danger">Rechazada</Badge>}
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-gold-300 first-letter:uppercase">{when(b.start)} · {t?.label}</p>
                  <p className="mt-0.5 text-[12px] text-stone">
                    {b.docType} {b.docNumber} · {b.phone} · {b.email}
                    {b.procedureInterest ? ` · Interés: ${b.procedureInterest}` : ""}
                  </p>
                  {b.notes && <p className="mt-1 text-[12px] italic text-stone">“{b.notes}”</p>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-[12.5px] text-graphite hover:border-gold-500/60" aria-label={`Escribir por WhatsApp a ${b.firstName}`}>
                    <MessageCircle className="size-4" /> WhatsApp
                  </a>
                  {b.status === "pendiente" &&
                    (confirmReject === b.id ? (
                      <>
                        <button onClick={() => update(b.id, "rechazada")} className="inline-flex h-9 items-center rounded-lg bg-danger/15 px-3 text-[12.5px] font-medium text-danger hover:bg-danger/25">
                          Sí, rechazar
                        </button>
                        <button onClick={() => setConfirmReject(null)} className="h-9 rounded-lg px-3 text-[12.5px] text-stone hover:text-ink">Cancelar</button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => setConfirmReject(b.id)} className="inline-flex h-9 items-center gap-1 rounded-lg border border-line px-3 text-[12.5px] text-stone hover:border-danger/50 hover:text-danger">
                          <X className="size-4" /> Rechazar
                        </button>
                        <button onClick={() => update(b.id, "confirmada")} className="inline-flex h-9 items-center gap-1 rounded-lg bg-gold-500 px-3 text-[12.5px] font-medium text-navy-950 hover:bg-gold-300">
                          <Check className="size-4" /> Confirmar
                        </button>
                      </>
                    ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
