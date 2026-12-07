"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { Search, User, CornerDownLeft } from "lucide-react";
import { NAV_ITEMS } from "@/lib/navigation";
import { normalize } from "@/lib/format";
import { listLocalPatients } from "@/lib/store/db";
import { useLive } from "@/lib/store/useLive";

export type SearchablePatient = { id: string; name: string; doc: string; phone: string };

type Result =
  | { kind: "patient"; id: string; title: string; sub: string; href: string }
  | { kind: "module"; id: string; title: string; sub: string; href: string };

/** Buscador global: pacientes por nombre, documento o teléfono, y módulos. Atajo Ctrl/⌘ + K. */
export function CommandSearch({ patients }: { patients: SearchablePatient[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);

  const { data: local } = useLive(listLocalPatients, ["patients"]);
  const index = useMemo(
    () =>
      [
        ...(local ?? []).map((p) => ({ id: p.id, name: `${p.firstName} ${p.lastName}`, doc: `${p.docType} ${p.docNumber}`, phone: p.phone })),
        ...patients,
      ].map((p) => ({ ...p, key: `${normalize(p.name)} ${p.doc.replace(/\D/g, "")} ${p.phone.replace(/\D/g, "")}` })),
    [patients, local],
  );

  const results: Result[] = useMemo(() => {
    const n = normalize(q);
    if (n.length < 2) return [];
    const digits = q.replace(/\D/g, "");
    const pts = index
      .filter((p) => p.key.includes(n) || (digits.length >= 3 && p.key.includes(digits)))
      .slice(0, 6)
      .map<Result>((p) => ({ kind: "patient", id: p.id, title: p.name, sub: `${p.doc} · ${p.phone}`, href: `/pacientes/${p.id}` }));
    const mods = NAV_ITEMS.filter((m) => normalize(m.label).includes(n))
      .slice(0, 3)
      .map<Result>((m) => ({ kind: "module", id: m.href, title: m.label, sub: m.description, href: m.href }));
    return [...pts, ...mods];
  }, [q, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => setCursor(0), [q]);

  const go = (r: Result) => {
    setOpen(false);
    setQ("");
    inputRef.current?.blur();
    router.push(r.href);
  };

  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone" />
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!results.length) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setCursor((c) => (c + 1) % results.length); }
          if (e.key === "ArrowUp") { e.preventDefault(); setCursor((c) => (c - 1 + results.length) % results.length); }
          if (e.key === "Enter") { e.preventDefault(); go(results[cursor]); }
          if (e.key === "Escape") { setOpen(false); inputRef.current?.blur(); }
        }}
        placeholder="Buscar paciente, documento o teléfono"
        aria-label="Buscar"
        role="combobox"
        aria-expanded={open && q.length >= 2}
        aria-controls="search-results"
        className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-16 text-[13.5px] text-graphite placeholder:text-stone/80 focus:border-gold-500 focus:outline-none"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-ivory px-1.5 text-[10.5px] text-stone sm:block">
        Ctrl K
      </kbd>

      {open && normalize(q).length >= 2 && (
        <div id="search-results" role="listbox" className="absolute inset-x-0 top-12 z-50 overflow-hidden rounded-xl border border-line bg-surface shadow-xl">
          {results.length === 0 ? (
            <p className="px-4 py-5 text-center text-[13px] text-stone">Sin resultados para “{q}”.</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1.5">
              {results.map((r, i) => (
                <li key={r.kind + r.id} role="option" aria-selected={i === cursor}>
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go(r)}
                    onMouseEnter={() => setCursor(i)}
                    className={clsx("flex w-full items-center gap-3 px-4 py-2.5 text-left", i === cursor && "bg-champagne-50")}
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-navy-950 text-gold-300">
                      {r.kind === "patient" ? <User className="size-4" /> : <Search className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-graphite">{r.title}</span>
                      <span className="block truncate text-[12px] text-stone">{r.sub}</span>
                    </span>
                    {i === cursor && <CornerDownLeft className="size-3.5 text-stone" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
