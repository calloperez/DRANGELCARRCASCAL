"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { ChevronsLeft, ChevronsRight, Menu, MoreHorizontal, X } from "lucide-react";
import { NAV_ITEMS } from "@/lib/navigation";
import { CommandSearch, type SearchablePatient } from "./CommandSearch";
import { useIdleLogout } from "./useIdleLogout";

const COLLAPSE_KEY = "psp.sidebar.collapsed";

export function AppShell({ children, patients }: { children: React.ReactNode; patients: SearchablePatient[] }) {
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
    <nav aria-label="Módulos" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const active = isActive(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            title={compact ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={clsx(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] transition",
              compact && "justify-center px-0",
              active ? "bg-navy-800 text-white" : "text-[#aeb6c4] hover:bg-navy-900 hover:text-white",
            )}
          >
            {active && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-gold-500" />}
            <Icon className={clsx("size-[18px] shrink-0", active ? "text-gold-300" : "text-[#7f8a9e] group-hover:text-gold-300")} strokeWidth={1.6} />
            {!compact && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  const brand = (compact: boolean) => (
    <Link href="/dashboard" className={clsx("flex items-center gap-3 px-5 pb-2 pt-6", compact && "justify-center px-0")}>
      <Image src="/brand/monograma.png" alt="Monograma AC" width={40} height={40} className="rounded-lg" priority />
      {!compact && (
        <div className="leading-tight">
          <div className="font-serif text-[19px] font-semibold text-gold-300">Dr. Ángel Carrascal</div>
          <div className="text-[10.5px] uppercase tracking-[0.22em] text-[#8f98a8]">Plastic Surgery Pro</div>
        </div>
      )}
    </Link>
  );

  return (
    <div className="flex min-h-dvh">
      {/* Barra lateral — escritorio y tablet */}
      <aside
        className={clsx(
          "sticky top-0 hidden h-dvh shrink-0 flex-col bg-navy-950 transition-[width] duration-200 md:flex",
          collapsed ? "w-[76px]" : "w-[264px]",
        )}
      >
        {brand(collapsed)}
        <div className="mx-5 mt-3 h-px bg-gradient-to-r from-transparent via-gold-700/50 to-transparent" />
        {navList(collapsed)}
        <button
          onClick={toggle}
          className="m-3 flex items-center justify-center gap-2 rounded-lg py-2 text-[12px] text-[#8f98a8] hover:bg-navy-900 hover:text-white"
          aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
        >
          {collapsed ? <ChevronsRight className="size-4" /> : (<><ChevronsLeft className="size-4" /> Colapsar</>)}
        </button>
      </aside>

      {/* Menú lateral — celular */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="absolute inset-0 bg-navy-950/50" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[280px] flex-col bg-navy-950">
            <button onClick={() => setDrawerOpen(false)} className="absolute right-3 top-3 p-2 text-[#8f98a8]" aria-label="Cerrar menú">
              <X className="size-5" />
            </button>
            {brand(false)}
            {navList(false)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-ivory/90 px-4 backdrop-blur md:px-8">
          <button className="-ml-1 p-2 text-graphite md:hidden" onClick={() => setDrawerOpen(true)} aria-label="Abrir menú">
            <Menu className="size-5" />
          </button>
          <CommandSearch patients={patients} />
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden rounded-full border border-champagne bg-champagne-50 px-2.5 py-1 text-[11px] font-medium text-gold-700 sm:inline">
              Modo demostración · datos ficticios
            </span>
            <div className="flex items-center gap-2.5">
              <div className="grid size-9 place-items-center rounded-full bg-navy-950 font-serif text-[15px] font-semibold text-gold-300">AC</div>
              <div className="hidden leading-tight lg:block">
                <div className="text-[13px] font-medium text-graphite">Dr. Ángel Carrascal</div>
                <div className="text-[11.5px] text-stone">Cirujano plástico</div>
              </div>
            </div>
          </div>
        </header>

        {idleWarning && (
          <div role="alert" className="border-b border-[#f0dcb8] bg-[#fbf1e1] px-4 py-2 text-center text-[13px] text-warning md:px-8">
            Por seguridad, la sesión se cerrará en {idleWarning} s por inactividad. Mueve el mouse o toca la pantalla para continuar.
          </div>
        )}

        <main className="flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-10">{children}</main>
      </div>

      {/* Barra inferior — celular */}
      <nav aria-label="Accesos rápidos" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-navy-800 bg-navy-950 pb-[env(safe-area-inset-bottom)] md:hidden">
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
