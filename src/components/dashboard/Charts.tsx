"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const GOLD = "#b8924a";
const NAVY = "#1b2c4a";
const STONE = "#9aa0a8";
const GRID = "#efe9de";
const axis = { fontSize: 12, fill: "#6b6f76" };
const tooltipStyle = { borderRadius: 10, border: "1px solid #ece5d8", fontSize: 12.5, boxShadow: "0 8px 24px rgb(11 22 38 / .08)" };

export function ActivityChart({ data }: { data: { mes: string; Consultas: number; Cirugías: number; Nuevos: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="mes" tick={axis} axisLine={false} tickLine={false} />
        <YAxis tick={axis} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend iconType="plainline" wrapperStyle={{ fontSize: 12.5, paddingTop: 8 }} />
        <Line type="monotone" dataKey="Consultas" stroke={NAVY} strokeWidth={2} dot={{ r: 3 }} />
        <Line type="monotone" dataKey="Nuevos" stroke={STONE} strokeWidth={2} strokeDasharray="4 4" dot={{ r: 3 }} />
        <Line type="monotone" dataKey="Cirugías" stroke={GOLD} strokeWidth={2.5} dot={{ r: 3.5 }} />
      </LineChart>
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
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#f6f0e4" }} formatter={(v) => [v, "Cirugías"]} />
        <Bar dataKey="count" fill={GOLD} radius={[0, 6, 6, 0]} barSize={16} />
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
          <span className="tabular text-[12.5px] font-semibold text-navy-950">{d.count}</span>
          <span className="col-span-2 h-2 overflow-hidden rounded-full bg-champagne-50">
            <span className="block h-full rounded-full bg-gradient-to-r from-navy-800 to-gold-500" style={{ width: `${(d.count / max) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
