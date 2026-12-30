"use client";
import { useState } from "react";
import Link from "next/link";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { CATEGORY_LIST, DASHBOARD_RING_CATEGORIES, getCategoryMeta } from "./Icons";
import { formatRupiah } from "@/lib/utils";

export interface CategoryTotal {
  key: string;
  label: string;
  total: number;
  type: "income" | "expense";
  color: string;
  emoji: string;
  bgClass: string;
  textClass: string;
}

interface Props {
  totalPemasukan: number;
  totalPengeluaran: number;
  expenseByCategory: { name: string; value: number; color: string }[];
  ringTotals: Record<string, { total: number; type: "income" | "expense" }>;
  periodLabel: string;
}

export default function DashboardInteractive({
  totalPemasukan,
  totalPengeluaran,
  expenseByCategory,
  ringTotals,
  periodLabel
}: Props) {
  const [hovered, setHovered] = useState<{ name: string; value: number; color: string } | null>(null);

  const hasExpenses = expenseByCategory.some((e) => e.value > 0);
  const chartData = hasExpenses
    ? expenseByCategory.filter((e) => e.value > 0)
    : [{ name: "Belum ada pengeluaran", value: 1, color: "#dcefc9" }];

  const ringItems: CategoryTotal[] = DASHBOARD_RING_CATEGORIES.map((catKey) => {
    const meta = CATEGORY_LIST.find((c) => c.key === catKey) || getCategoryMeta(catKey);
    const info = ringTotals[catKey] || {
      total: 0,
      type: catKey === "Iuran Kas" ? "income" : "expense"
    };
    return {
      key: catKey,
      label: meta.label,
      total: info.total,
      type: info.type,
      color: meta.color,
      emoji: meta.emoji,
      bgClass: meta.bgClass,
      textClass: meta.textClass
    };
  });

  const leftItems = ringItems.slice(0, 4);
  const rightItems = ringItems.slice(4, 8);

  const activePercent =
    hovered && totalPengeluaran > 0
      ? Math.round((hovered.value / totalPengeluaran) * 100)
      : null;

  return (
    <div className="card-elevated p-5 md:p-7">
      <div className="flex items-center justify-between flex-wrap gap-2 mb-5">
        <div>
          <h2 className="font-bold font-display text-lg text-[var(--text)]">
            Ringkasan Kategori
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Distribusi pengeluaran & pemasukan periode {periodLabel}
          </p>
        </div>
        <Link
          href="/transaksi"
          className="text-xs font-semibold text-jungle-600 dark:text-jungle-300 hover:underline"
        >
          Lihat semua transaksi →
        </Link>
      </div>

      {/* Desktop: Circular Grid Flanking the Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px_1fr] gap-5 items-center">
        {/* Left Ring Categories (Desktop) */}
        <div className="hidden lg:grid grid-cols-1 gap-3">
          {leftItems.map((item) => (
            <CategoryPill
              key={item.key}
              item={item}
              active={hovered?.name === item.key}
              onHover={(isOver) => {
                if (item.type === "expense" && item.total > 0) {
                  setHovered(isOver ? { name: item.key, value: item.total, color: item.color } : null);
                }
              }}
            />
          ))}
        </div>

        {/* Center Interactive Donut Chart */}
        <div className="relative mx-auto w-full max-w-[300px] h-[280px] flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="68%"
                outerRadius="90%"
                paddingAngle={hasExpenses ? 3 : 0}
                stroke="none"
                onMouseEnter={(_, idx) => {
                  if (hasExpenses) setHovered(chartData[idx]);
                }}
                onMouseLeave={() => setHovered(null)}
              >
                {chartData.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={entry.color}
                    className="transition-opacity cursor-pointer outline-none"
                    opacity={hovered && hovered.name !== entry.name ? 0.35 : 1}
                  />
                ))}
              </Pie>
              {hasExpenses && (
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
              )}
            </PieChart>
          </ResponsiveContainer>

          {/* Center Summary inside Donut */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-10">
            {hovered ? (
              <>
                <span
                  className="text-[11px] font-bold uppercase tracking-wide"
                  style={{ color: hovered.color }}
                >
                  {hovered.name}
                </span>
                <p className="text-lg font-extrabold text-[var(--text)] mt-0.5">
                  {formatRupiah(hovered.value)}
                </p>
                {activePercent !== null && (
                  <span className="mt-1 inline-flex rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
                    {activePercent}% dari pengeluaran
                  </span>
                )}
              </>
            ) : (
              <>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                  Pengeluaran
                </span>
                <p className="text-lg font-extrabold text-rose-600 dark:text-rose-400 leading-tight">
                  {formatRupiah(totalPengeluaran)}
                </p>
                <div className="w-12 h-px bg-[var(--border)] my-1.5" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
                  Pemasukan
                </span>
                <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 leading-tight">
                  {formatRupiah(totalPemasukan)}
                </p>
              </>
            )}
          </div>
        </div>

        {/* Right Ring Categories (Desktop) */}
        <div className="hidden lg:grid grid-cols-1 gap-3">
          {rightItems.map((item) => (
            <CategoryPill
              key={item.key}
              item={item}
              active={hovered?.name === item.key}
              onHover={(isOver) => {
                if (item.type === "expense" && item.total > 0) {
                  setHovered(isOver ? { name: item.key, value: item.total, color: item.color } : null);
                }
              }}
            />
          ))}
        </div>
      </div>

      {/* Mobile / Tablet Category Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 lg:hidden">
        {ringItems.map((item) => (
          <Link
            key={item.key}
            href={`/transaksi?tag=${encodeURIComponent(item.key)}`}
            className="flex flex-col items-center text-center rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-3 hover:border-jungle-400 transition"
          >
            <div className={`h-10 w-10 rounded-full flex items-center justify-center text-lg ${item.bgClass}`}>
              {item.emoji}
            </div>
            <p className="text-xs font-semibold mt-2 truncate w-full">{item.label}</p>
            <p
              className={`text-xs font-bold mt-0.5 ${
                item.type === "income"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : item.total > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-[var(--text-muted)]"
              }`}
            >
              {formatRupiah(item.total)}
            </p>
          </Link>
        ))}
      </div>

      {/* Color Legend Bar */}
      {hasExpenses && (
        <div className="mt-5 pt-4 border-t border-[var(--border)] flex flex-wrap gap-3 justify-center">
          {expenseByCategory
            .filter((e) => e.value > 0)
            .map((e) => {
              const pct = totalPengeluaran > 0 ? Math.round((e.value / totalPengeluaran) * 100) : 0;
              return (
                <Link
                  key={e.name}
                  href={`/transaksi?tag=${encodeURIComponent(e.name)}`}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text)] transition"
                >
                  <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: e.color }} />
                  <span className="font-medium">{e.name}</span>
                  <span className="font-bold text-[var(--text)]">{pct}%</span>
                </Link>
              );
            })}
        </div>
      )}
    </div>
  );
}

function CategoryPill({
  item,
  active,
  onHover
}: {
  item: CategoryTotal;
  active: boolean;
  onHover: (isOver: boolean) => void;
}) {
  return (
    <Link
      href={`/transaksi?tag=${encodeURIComponent(item.key)}`}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-all ${
        active
          ? "border-jungle-500 bg-jungle-50/70 dark:bg-jungle-800/60 shadow-sm scale-[1.01]"
          : "border-[var(--border)] bg-[var(--surface-muted)]/60 hover:border-jungle-300 hover:bg-[var(--surface)]"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className={`h-10 w-10 rounded-full flex items-center justify-center text-lg shrink-0 ${item.bgClass}`}>
          {item.emoji}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold text-[var(--text)] truncate">{item.label}</p>
          <p className="text-[10px] text-[var(--text-muted)]">
            {item.type === "income" ? "Pemasukan" : "Pengeluaran"}
          </p>
        </div>
      </div>
      <div className="text-right shrink-0">
        <p
          className={`text-xs font-extrabold ${
            item.type === "income"
              ? "text-emerald-600 dark:text-emerald-400"
              : item.total > 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-[var(--text-muted)]"
          }`}
        >
          {formatRupiah(item.total)}
        </p>
      </div>
    </Link>
  );
}
