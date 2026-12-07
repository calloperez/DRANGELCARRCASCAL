import clsx from "clsx";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

/** Variación porcentual frente al mismo tramo del mes anterior. */
export function Delta({ current, previous, label = "vs. mes anterior" }: { current: number; previous: number; label?: string }) {
  if (previous <= 0) return <span className="text-[12px] text-stone">Sin referencia del mes anterior</span>;
  const change = Math.round(((current - previous) / previous) * 100);
  const up = change >= 0;
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-stone">
      <span className={clsx("tabular inline-flex items-center gap-0.5 font-semibold", up ? "text-success" : "text-danger")}>
        {up ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
        {Math.abs(change)} %
      </span>
      {label}
    </span>
  );
}

/** Mini gráfico de área en SVG, sin librería, para tendencias de 6 meses. */
export function Sparkline({ values, labels, className }: { values: number[]; labels?: string[]; className?: string }) {
  const W = 240;
  const H = 64;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 6 - (v / max) * (H - 14)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  return (
    <div className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-16 w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id="spark-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b8924a" stopOpacity="0.35" />
            <stop offset="1" stopColor="#b8924a" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#spark-fill)" />
        <path d={line} fill="none" stroke="#b8924a" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      {labels && (
        <div className="mt-1 flex justify-between text-[10.5px] text-stone">
          {labels.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      )}
    </div>
  );
}
