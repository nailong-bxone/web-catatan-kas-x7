"use client";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend
} from "recharts";
import { formatRupiah } from "@/lib/utils";

export default function TrendChart({
  data
}: {
  data: { bulan: string; pemasukan: number; pengeluaran: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="gradIncome" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#16a34a" stopOpacity={0.32} />
            <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="gradExpense" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#e11d48" stopOpacity={0.28} />
            <stop offset="95%" stopColor="#e11d48" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,130,90,0.18)" vertical={false} />
        <XAxis dataKey="bulan" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis
          fontSize={11}
          width={56}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
        />
        <Tooltip
          formatter={(value: number, name: string) => [formatRupiah(value), name]}
          contentStyle={{
            borderRadius: "14px",
            border: "1px solid var(--border)",
            backgroundColor: "var(--surface)",
            color: "var(--text)",
            fontSize: "12px",
            boxShadow: "0 8px 24px -6px rgba(0,0,0,0.12)"
          }}
        />
        <Legend iconType="circle" wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
        <Area
          type="monotone"
          dataKey="pemasukan"
          name="Pemasukan"
          stroke="#16a34a"
          strokeWidth={2.5}
          fill="url(#gradIncome)"
        />
        <Area
          type="monotone"
          dataKey="pengeluaran"
          name="Pengeluaran"
          stroke="#e11d48"
          strokeWidth={2.5}
          fill="url(#gradExpense)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
