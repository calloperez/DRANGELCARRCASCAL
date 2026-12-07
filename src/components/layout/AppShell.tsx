"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { ChevronsLeft, ChevronsRight, LogOut, Menu, MoreHorizontal, X } from "lucide-react";
import { NAV_ITEMS, NAV_SECTIONS } from "@/lib/navigation";
import { CommandSearch, type SearchablePatient } from "./CommandSearch";
import { AlertsMenu, type ShellAlert } from "./AlertsMenu";
import { useIdleLogout } from "./useIdleLogout";

const COLLAPSE_KEY = "psp.sidebar.collapsed";

export function AppShell({
  children,
  patients,
  alerts,
}: {
  children: React.ReactNode;
  patients: SearchablePatient[];
  alerts: ShellAlert[];
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const idleWarning = useIdleLogout();

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {}
  }, []);

  useEffect(() => setDrawerOpen(false), [pathname]);

  const toggle = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const navList = (compact: boolean) => (
    <nav aria-label="Módulos" className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]">
      {NAV_SECTIONS.map((section) => (
        <div key={section} className="mt-5 first:mt-3">
          {compact ? (
            <div className="mx-auto mb-2 h-px w-6 bg-navy-800" />
          ) : (
            <p className="mb-1.5 px-3 text-[11px] font-medium text-[#6f7a8e]">{section}</p>
          )}
          <div className="space-y-0.5">
            {NAV_ITEMS.filter((i) => i.section === section).map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={compact ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] transition-colors",
                    compact && "justify-center px-0 py-2.5",
                    active
                      ? "bg-gradient-to-r from-gold-500/[0.16] to-transparent text-white"
                      : "text-[#aab3c2] hover:bg-white/[0.04] hover:text-white",
                  )}
                >
                  {active && <span className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-gold-300" />}
                  <Icon
                    className={clsx("size-[18px] shrink-0", active ? "text-gold-300" : "text-[#7a859a] group-hover:text-gold-300")}
                    strokeWidth={1.5}
                  />
                  {!compact && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const brand = (compact: boolean) => (
    <Link href="/dashboard" className={clsx("flex items-center gap-3 px-5 pb-4 pt-6", compact && "justify-center px-0")}>
      <Image src="/brand/monograma.png" alt="Monograma AC" width={42} height={42} className="rounded-[10px] ring-1 ring-gold-500/30" priority />
      {!compact && (
        <div className="leading-tight">
          <div className="font-serif text-[20px] font-semibold text-gold-300">Dr. Ángel Carrascal</div>
          <div className="text-[11.5px] text-[#8f98a8]">Cirugía plástica</div>
        </div>
      )}
    </Link>
  );

  const userCard = (compact: boolean) => (
    <div className={clsx("mx-3 mb-3 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-2.5", compact && "justify-center border-0 bg-transparent p-0")}>
      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold-300 to-gold-700 font-serif text-[15px] font-semibold text-navy-950">AC</div>
      {!compact && (
        <>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-[13px] font-medium text-white">Dr. Ángel Carrascal</div>
            <div className="text-[11.5px] text-[#8f98a8]">Cirujano · administrador</div>
          </div>
          <Link href="/login" title="Cerrar sesión" aria-label="Cerrar sesión" className="rounded-md p-1.5 text-[#8f98a8] hover:bg-white/[0.06] hover:text-white">
            <LogOut className="size-4" />
          </Link>
        </>
      )}
    </div>
  );

  return (
    <div className="flex min-h-dvh">
      {/* Barra lateral — escritorio y tablet */}
      <aside
        className={clsx(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-black/20 bg-navy-950 bg-[radial-gradient(120%_60%_at_0%_0%,rgba(184,146,74,0.10),transparent_60%)] transition-[width] duration-200 md:flex",
          collapsed ? "w-[76px]" : "w-[260px]",
        )}
      >
        {brand(collapsed)}
        <div className="mx-5 h-px bg-gradient-to-r from-gold-500/40 via-gold-500/10 to-transparent" />
        {navList(collapsed)}
        {userCard(collapsed)}
        <button
          onClick={toggle}
          className="mx-3 mb-3 flex items-center justify-center gap-2 rounded-lg py-1.5 text-[12px] text-[#6f7a8e] hover:text-white"
          aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
        >
          {collapsed ? <ChevronsRight className="size-4" /> : (<><ChevronsLeft className="size-4" /> Colapsar menú</>)}
        </button>
      </aside>

      {/* Menú lateral — celular */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[284px] flex-col bg-navy-950">
            <button onClick={() => setDrawerOpen(false)} className="absolute right-3 top-3 p-2 text-[#8f98a8]" aria-label="Cerrar menú">
              <X className="size-5" />
            </button>
            {brand(false)}
            {navList(false)}
            {userCard(false)}
          </aside>
        </div>
      )}

      <div className="relative isolate flex min-w-0 flex-1 flex-col">
        {/* Fondo de marca: logo como marca de agua y resplandor dorado */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(70%_55%_at_85%_10%,rgba(184,146,74,0.14),transparent_60%),radial-gradient(60%_50%_at_10%_100%,rgba(40,70,120,0.25),transparent_60%)]" />
          <Image
            src="/brand/logo-carrascal.png"
            alt=""
            width={1254}
            height={1254}
            className="absolute -bottom-[12vh] -right-[8vw] h-[95vh] w-auto max-w-none opacity-[0.13] mix-blend-lighten md:opacity-[0.16]"
            priority
          />
        </div>
        <header className="sticky top-0 z-30 flex h-[68px] items-center gap-3 border-b border-white/[0.06] bg-ivory/60 px-4 backdrop-blur-xl md:px-8">
          <button className="-ml-1 p-2 text-graphite md:hidden" onClick={() => setDrawerOpen(true)} aria-label="Abrir menú">
            <Menu className="size-5" />
          </button>
          <CommandSearch patients={patients} />
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-1.5 text-[12px] text-stone xl:inline-flex">
              <span className="size-1.5 rounded-full bg-gold-500" />
              Demostración con datos ficticios
            </span>
            <AlertsMenu alerts={alerts} />
          </div>
        </header>

        {idleWarning && (
          <div role="alert" className="border-b border-warning/25 bg-warning/12 px-4 py-2 text-center text-[13px] text-warning md:px-8">
            Por seguridad, la sesión se cerrará en {idleWarning} s por inactividad. Mueve el mouse o toca la pantalla para continuar.
          </div>
        )}

        <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-12 md:pt-8">{children}</main>
      </div>

      {/* Barra inferior — celular */}
      <nav aria-label="Accesos rápidos" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-navy-800 bg-navy-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {NAV_ITEMS.filter((i) => i.mobile).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link key={item.href} href={item.href} className={clsx("flex flex-col items-center gap-1 py-2.5 text-[10.5px]", active ? "text-gold-300" : "text-[#8f98a8]")}>
              <Icon className="size-5" strokeWidth={1.6} />
              {item.label === "Dashboard" ? "Hoy" : item.label}
            </Link>
          );
        })}
        <button onClick={() => setDrawerOpen(true)} className="flex flex-col items-center gap-1 py-2.5 text-[10.5px] text-[#8f98a8]">
          <MoreHorizontal className="size-5" strokeWidth={1.6} />
          Más
        </button>
      </nav>
    </div>
  );
}
