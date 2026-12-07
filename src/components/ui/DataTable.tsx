import clsx from "clsx";
import Link from "next/link";

export type Column<T> = {
  header: string;
  cell: (row: T) => React.ReactNode;
  align?: "left" | "right";
  className?: string;
  /** Ocultar en pantallas chicas */
  hideOnMobile?: boolean;
};

/** Tabla de lectura con filas enlazables; en celular oculta columnas secundarias. */
export function DataTable<T>({
  rows,
  columns,
  rowHref,
  rowKey,
  empty = "No hay registros.",
}: {
  rows: T[];
  columns: Column<T>[];
  rowHref?: (row: T) => string;
  rowKey: (row: T) => string;
  empty?: string;
}) {
  if (rows.length === 0) return <p className="px-5 py-10 text-center text-[13.5px] text-stone">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead className="text-[12px] text-stone">
          <tr className="border-b border-line">
            {columns.map((c) => (
              <th
                key={c.header}
                className={clsx("px-5 py-2.5 font-medium", c.align === "right" && "text-right", c.hideOnMobile && "hidden md:table-cell")}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((r) => (
            <tr key={rowKey(r)} className="group hover:bg-white/[0.025]">
              {columns.map((c, i) => {
                const content = c.cell(r);
                return (
                  <td
                    key={c.header}
                    className={clsx("px-5 py-3 align-middle", c.align === "right" && "tabular text-right", c.hideOnMobile && "hidden md:table-cell", c.className)}
                  >
                    {i === 0 && rowHref ? (
                      <Link href={rowHref(r)} className="font-medium text-ink hover:text-gold-300">
                        {content}
                      </Link>
                    ) : (
                      content
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatRow({ items }: { items: { label: string; value: string; tone?: "warning" | "success" }[] }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-card)] border border-line bg-line sm:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="bg-surface/90 px-5 py-4">
          <p className="text-[12.5px] text-stone">{i.label}</p>
          <p
            className={clsx(
              "tabular mt-1.5 text-[24px] font-semibold leading-none tracking-tight",
              i.tone === "warning" ? "text-warning" : i.tone === "success" ? "text-success" : "text-ink",
            )}
          >
            {i.value}
          </p>
        </div>
      ))}
    </div>
  );
}

/** Barras horizontales en HTML: legibles y sin librería. */
export function BarList({ items, format = (n: number) => String(n) }: { items: { label: string; value: number }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="truncate text-graphite">{i.label}</span>
            <span className="tabular shrink-0 font-medium text-ink">{format(i.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-white/[0.05]">
            <div className="h-full rounded-full bg-gradient-to-r from-gold-700/50 to-gold-500" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
