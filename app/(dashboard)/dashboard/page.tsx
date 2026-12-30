import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import DashboardInteractive from "@/components/DashboardInteractive";
import TrendChart from "@/components/TrendChart";
import { getCategoryMeta, DASHBOARD_RING_CATEGORIES, ChevronLeftIcon, ChevronRightIcon, BellIcon, WalletIcon } from "@/components/Icons";
import { formatRupiah, NAMA_BULAN } from "@/lib/utils";
import { resetSaldoAction } from "./actions";

const PESAN_ERROR: Record<string, string> = {
  akses_ditolak: "Anda tidak memiliki izin untuk mengakses halaman tersebut.",
  gagal_reset_saldo: "Gagal mereset saldo dashboard."
};

function shiftPeriod(mode: "bulanan" | "tahunan", tahun: number, bulan: number, delta: number) {
  if (mode === "tahunan") {
    return { tahun: tahun + delta, bulan };
  }
  const d = new Date(tahun, bulan - 1 + delta, 1);
  return { tahun: d.getFullYear(), bulan: d.getMonth() + 1 };
}

export default async function DashboardPage({
  searchParams
}: {
  searchParams: { error?: string; mode?: string; bulan?: string; tahun?: string };
}) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const now = new Date();
  const mode: "bulanan" | "tahunan" = searchParams.mode === "tahunan" ? "tahunan" : "bulanan";
  const bParam = Number(searchParams.bulan);
  const tParam = Number(searchParams.tahun);
  const bulan = Number.isInteger(bParam) && bParam >= 1 && bParam <= 12 ? bParam : now.getMonth() + 1;
  const tahun = Number.isInteger(tParam) && tParam >= 2000 && tParam <= 2100 ? tParam : now.getFullYear();

  const pesanError = searchParams.error ? PESAN_ERROR[searchParams.error] || "Terjadi kesalahan." : null;

  const { data: setting } = await supabase.from("cash_settings").select("*").limit(1).maybeSingle();
  const resetAt = setting?.saldo_reset_at || "1970-01-01T00:00:00.000Z";

  const [{ data: incomeRows }, { data: expenseRows }, { data: tunggakanRows }, { data: pengumuman }] =
    await Promise.all([
      supabase
        .from("income")
        .select("nominal, kategori, tanggal, created_at")
        .is("deleted_at", null)
        .gte("created_at", resetAt),
      supabase
        .from("expenses")
        .select("nominal, kategori, tanggal, created_at")
        .is("deleted_at", null)
        .eq("status", "approved")
        .gte("created_at", resetAt),
      supabase
        .from("iuran_payments")
        .select("nominal")
        .eq("status", "belum_lunas")
        .eq("tahun", tahun),
      supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(4)
    ]);

  // All-time (since reset) balance = All Accounts
  const allIncome = (incomeRows || []).reduce((s, r) => s + Number(r.nominal), 0);
  const allExpense = (expenseRows || []).reduce((s, r) => s + Number(r.nominal), 0);
  const saldoKeseluruhan = allIncome - allExpense;
  const totalTunggakan = (tunggakanRows || []).reduce((s, r) => s + Number(r.nominal), 0);

  // Filter rows by active time range (bulanan / tahunan)
  const inPeriod = (tanggal: string) => {
    const d = new Date(tanggal);
    if (mode === "tahunan") return d.getFullYear() === tahun;
    return d.getFullYear() === tahun && d.getMonth() + 1 === bulan;
  };

  const periodIncomeRows = (incomeRows || []).filter((r) => inPeriod(r.tanggal));
  const periodExpenseRows = (expenseRows || []).filter((r) => inPeriod(r.tanggal));

  const periodPemasukan = periodIncomeRows.reduce((s, r) => s + Number(r.nominal), 0);
  const periodPengeluaran = periodExpenseRows.reduce((s, r) => s + Number(r.nominal), 0);

  // Aggregate categories for Donut Chart & Circular Ring Grid
  const expenseAgg: Record<string, { value: number; color: string }> = {};
  const ringTotals: Record<string, { total: number; type: "income" | "expense" }> = {};

  for (const catKey of DASHBOARD_RING_CATEGORIES) {
    ringTotals[catKey] = { total: 0, type: catKey === "Iuran Kas" ? "income" : "expense" };
  }

  for (const r of periodIncomeRows) {
    const meta = getCategoryMeta(r.kategori);
    if (meta.key === "Iuran Kas") {
      ringTotals["Iuran Kas"].total += Number(r.nominal);
    }
  }

  for (const r of periodExpenseRows) {
    const meta = getCategoryMeta(r.kategori);
    if (!expenseAgg[meta.key]) {
      expenseAgg[meta.key] = { value: 0, color: meta.color };
    }
    expenseAgg[meta.key].value += Number(r.nominal);

    if (ringTotals[meta.key]) {
      ringTotals[meta.key].total += Number(r.nominal);
    } else {
      ringTotals["Lainnya"].total += Number(r.nominal);
    }
  }

  const expenseByCategory = Object.entries(expenseAgg)
    .map(([name, info]) => ({ name, value: info.value, color: info.color }))
    .sort((a, b) => b.value - a.value);

  // Trend 6 bulan terakhir
  const bulanList: { key: string; bulan: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    bulanList.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}`,
      bulan: NAMA_BULAN[d.getMonth()].slice(0, 3)
    });
  }
  const chartData = bulanList.map(({ key, bulan: lbl }) => {
    const [y, m] = key.split("-").map(Number);
    const pemasukan = (incomeRows || [])
      .filter((r) => {
        const d = new Date(r.tanggal);
        return d.getFullYear() === y && d.getMonth() + 1 === m;
      })
      .reduce((s, r) => s + Number(r.nominal), 0);
    const pengeluaran = (expenseRows || [])
      .filter((r) => {
        const d = new Date(r.tanggal);
        return d.getFullYear() === y && d.getMonth() + 1 === m;
      })
      .reduce((s, r) => s + Number(r.nominal), 0);
    return { bulan: lbl, pemasukan, pengeluaran };
  });

  const prev = shiftPeriod(mode, tahun, bulan, -1);
  const next = shiftPeriod(mode, tahun, bulan, 1);
  const periodLabel = mode === "tahunan" ? `Tahun ${tahun}` : `${NAMA_BULAN[bulan - 1]} ${tahun}`;
  const bisaEdit = profile.role === "admin" || profile.role === "bendahara";

  return (
    <div className="space-y-6">
      {pesanError && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm px-4 py-3">
          {pesanError}
        </div>
      )}

      {/* Hero Header Card: All Accounts Saldo + Filter Waktu */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-jungle-700 via-jungle-800 to-jungle-950 p-6 md:p-7 text-white shadow-card">
        <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-ember-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-12 h-56 w-56 rounded-full bg-jungle-400/20 blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur px-3 py-1 text-xs font-semibold text-jungle-100">
              <WalletIcon className="w-3.5 h-3.5 text-ember-300" />
              <span>All Accounts · Kas Kelas X-7</span>
            </div>
            <p className="mt-3 text-3xl sm:text-4xl font-extrabold font-display tracking-tight">
              {formatRupiah(saldoKeseluruhan)}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-jungle-100/90">
              <span>
                Pemasukan ({periodLabel}):{" "}
                <strong className="text-emerald-300">+{formatRupiah(periodPemasukan)}</strong>
              </span>
              <span>
                Pengeluaran:{" "}
                <strong className="text-rose-300">-{formatRupiah(periodPengeluaran)}</strong>
              </span>
              <span>
                Tunggakan {tahun}:{" "}
                <strong className="text-ember-300">{formatRupiah(totalTunggakan)}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Mode Switcher */}
            <div className="inline-flex rounded-xl bg-white/10 p-1 backdrop-blur">
              <Link
                href={`/dashboard?mode=bulanan&bulan=${bulan}&tahun=${tahun}`}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === "bulanan" ? "bg-white text-jungle-800 shadow-sm" : "text-jungle-100 hover:bg-white/10"
                }`}
              >
                Bulanan
              </Link>
              <Link
                href={`/dashboard?mode=tahunan&bulan=${bulan}&tahun=${tahun}`}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  mode === "tahunan" ? "bg-white text-jungle-800 shadow-sm" : "text-jungle-100 hover:bg-white/10"
                }`}
              >
                Tahunan
              </Link>
            </div>

            {/* Period Prev / Next */}
            <div className="inline-flex items-center justify-between gap-2 rounded-xl bg-white/10 backdrop-blur px-2 py-1.5">
              <Link
                href={`/dashboard?mode=${mode}&bulan=${prev.bulan}&tahun=${prev.tahun}`}
                className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-white/15 transition"
                aria-label="Periode sebelumnya"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </Link>
              <span className="min-w-[120px] text-center text-xs font-bold tracking-wide">
                {periodLabel}
              </span>
              <Link
                href={`/dashboard?mode=${mode}&bulan=${next.bulan}&tahun=${next.tahun}`}
                className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-white/15 transition"
                aria-label="Periode berikutnya"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </Link>
            </div>

            {profile.role === "admin" && (
              <form action={resetSaldoAction}>
                <button
                  type="submit"
                  className="btn-accent text-xs py-2 px-3.5 w-full sm:w-auto"
                  title="Hanya menandai ulang titik hitung saldo, histori tetap tersimpan"
                >
                  Reset Saldo
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Donut Chart + Circular Category Grid */}
      <DashboardInteractive
        totalPemasukan={periodPemasukan}
        totalPengeluaran={periodPengeluaran}
        expenseByCategory={expenseByCategory}
        ringTotals={ringTotals}
        periodLabel={periodLabel}
      />

      {/* Trend Chart + Papan Pengumuman */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-bold font-display text-base">Tren 6 Bulan Terakhir</h3>
              <p className="text-xs text-[var(--text-muted)]">Perbandingan arus kas masuk & keluar</p>
            </div>
            <Link href="/iuran" className="btn-outline text-xs py-1.5 px-3">
              Rekap Iuran
            </Link>
          </div>
          <TrendChart data={chartData} />
        </div>

        <div className="card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="h-8 w-8 rounded-xl bg-ember-100 dark:bg-ember-600/20 text-amber-700 dark:text-ember-300 flex items-center justify-center">
                <BellIcon className="w-4 h-4" />
              </span>
              <h3 className="font-bold font-display text-base">Papan Pengumuman</h3>
            </div>
            {bisaEdit && (
              <Link href="/pesan" className="text-xs font-semibold text-jungle-600 dark:text-jungle-300 hover:underline">
                + Buat
              </Link>
            )}
          </div>

          <div className="space-y-3 flex-1">
            {(pengumuman || []).length === 0 ? (
              <div className="rounded-2xl bg-[var(--surface-muted)] p-4 text-center">
                <p className="text-xs text-[var(--text-muted)]">Belum ada pengumuman terbaru.</p>
              </div>
            ) : (
              (pengumuman || []).map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5"
                >
                  <p className="text-sm font-bold text-[var(--text)]">{p.judul}</p>
                  <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">{p.isi}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {!bisaEdit && (
        <p className="text-xs text-center text-[var(--text-muted)]">
          Mode tampilan Anggota (hanya baca). Hubungi Bendahara atau Administrator untuk pencatatan transaksi.
        </p>
      )}
    </div>
  );
}
