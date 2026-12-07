"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const GOLD = "#b8924a";
const NAVY = "#9fb4d6";
const STONE = "#6f7a8e";
const GRID = "#1b2840";
const axis = { fontSize: 12, fill: "#8f98a8" };
const tooltipStyle = { borderRadius: 10, border: "1px solid #2a3a56", background: "#0d1a2d", color: "#f4eee3", fontSize: 12.5, boxShadow: "0 12px 32px rgb(0 0 0 / .45)" };

export function ActivityChart({ data }: { data: { mes: string; Consultas: number; Cirugías: number; Nuevos: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={264}>
      <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
        <defs>
          <linearGradient id="g-consultas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={NAVY} stopOpacity={0.22} />
            <stop offset="1" stopColor={NAVY} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="g-cirugias" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={GOLD} stopOpacity={0.4} />
            <stop offset="1" stopColor={GOLD} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="mes" tick={axis} axisLine={false} tickLine={false} />
        <YAxis tick={axis} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12.5, paddingTop: 8 }} />
        <Area type="monotone" dataKey="Consultas" stroke={NAVY} strokeWidth={2} fill="url(#g-consultas)" dot={false} activeDot={{ r: 4 }} />
        <Area type="monotone" dataKey="Nuevos" stroke={STONE} strokeWidth={1.5} strokeDasharray="4 4" fill="none" dot={false} />
        <Area type="monotone" dataKey="Cirugías" stroke={GOLD} strokeWidth={2.5} fill="url(#g-cirugias)" dot={false} activeDot={{ r: 4 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ProceduresChart({ data }: { data: { name: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" tick={axis} axisLine={false} tickLine={false} allowDecimals={false} />
        <YAxis type="category" dataKey="name" tick={axis} axisLine={false} tickLine={false} width={150} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(184,146,74,0.08)" }} formatter={(v) => [v, "Cirugías"]} />
        <Bar dataKey="count" fill={GOLD} radius={[0, 4, 4, 0]} barSize={12} label={{ position: "right", fontSize: 12, fill: "#e6e0d4" }} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function FunnelChart({ data }: { data: { stage: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.stage} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
          <span className="truncate text-[12.5px] text-stone">{d.stage}</span>
          <span className="tabular text-[12.5px] font-semibold text-ink">{d.count}</span>
          <span className="col-span-2 h-2 overflow-hidden rounded-full bg-champagne-50">
            <span className="block h-full rounded-full bg-gradient-to-r from-gold-700/40 to-gold-500" style={{ width: `${(d.count / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
