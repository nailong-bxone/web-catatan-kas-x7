import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import CircularProgress from "@/components/CircularProgress";
import {
  BankIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  TargetIcon,
  WalletIcon
} from "@/components/Icons";
import {
  togglePembayaranAction,
  updateMasterKasAction,
  tambahAkunAction,
  hapusAkunAction,
  tambahGoalAction,
  updateGoalProgressAction,
  hapusGoalAction
} from "./actions";
import { formatRupiah, NAMA_BULAN } from "@/lib/utils";
import type { ClassGoal, FundAccount } from "@/lib/types";

const PESAN_ERROR: Record<string, string> = {
  data_tidak_valid: "Data tidak valid. Pastikan nominal diisi dengan benar.",
  gagal_update_iuran: "Gagal memperbarui status pembayaran iuran.",
  gagal_update_master: "Gagal menyimpan pengaturan master kas.",
  gagal_simpan_akun: "Gagal menyimpan sumber dana. Pastikan tabel 'accounts' sudah dibuat di Supabase.",
  gagal_simpan_target: "Gagal menyimpan target kelas. Pastikan tabel 'class_goals' sudah dibuat di Supabase."
};

export default async function IuranPage({
  searchParams
}: {
  searchParams: { tahun?: string; error?: string };
}) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const now = new Date();
  const tahunParam = Number(searchParams.tahun);
  const tahun = Number.isInteger(tahunParam) && tahunParam >= 2000 && tahunParam <= 2100 ? tahunParam : now.getFullYear();

  const isAdmin = profile.role === "admin";
  const bisaEdit = isAdmin || profile.role === "bendahara";
  const pesanError = searchParams.error ? PESAN_ERROR[searchParams.error] || "Terjadi kesalahan." : null;

  const [
    { data: members },
    { data: payments },
    { data: setting },
    { data: incomeRows },
    { data: expenseRows },
    accountsRes,
    goalsRes
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, nis")
      .eq("status", "aktif")
      .is("deleted_at", null)
      .order("full_name"),
    supabase.from("iuran_payments").select("*").eq("tahun", tahun),
    supabase.from("cash_settings").select("*").limit(1).maybeSingle(),
    supabase.from("income").select("nominal, account_id").is("deleted_at", null),
    supabase.from("expenses").select("nominal, account_id").is("deleted_at", null).eq("status", "approved"),
    supabase.from("accounts").select("*").order("created_at", { ascending: true }),
    supabase.from("class_goals").select("*").order("created_at", { ascending: true })
  ]);

  const nominalIuran = Number(setting?.nominal) > 0 ? Number(setting?.nominal) : 10000;
  const totalMasuk = (incomeRows || []).reduce((s, r) => s + Number(r.nominal), 0);
  const totalKeluar = (expenseRows || []).reduce((s, r) => s + Number(r.nominal), 0);
  const saldoKasTotal = totalMasuk - totalKeluar;

  const accountsMissing = Boolean(accountsRes.error);
  const goalsMissing = Boolean(goalsRes.error);
  const accounts: FundAccount[] = accountsMissing ? [] : ((accountsRes.data as FundAccount[]) || []);
  const goals: ClassGoal[] = goalsMissing ? [] : ((goalsRes.data as ClassGoal[]) || []);

  // Compute balance per account
  function saldoAkun(acc: FundAccount) {
    const masuk = (incomeRows || [])
      .filter((r: any) => r.account_id === acc.id)
      .reduce((s, r) => s + Number(r.nominal), 0);
    const keluar = (expenseRows || [])
      .filter((r: any) => r.account_id === acc.id)
      .reduce((s, r) => s + Number(r.nominal), 0);
    return Number(acc.saldo_awal) + masuk - keluar;
  }

  // Monthly checklist helper (minggu = 1 is canonical monthly entry; backward-compatible)
  function isBulanLunas(profileId: string, bulan: number) {
    return Boolean(
      payments?.some((p) => p.profile_id === profileId && p.bulan === bulan && p.minggu === 1 && p.status === "lunas")
    );
  }

  function hasAnyPaidInMonth(profileId: string, bulan: number) {
    return Boolean(
      payments?.some((p) => p.profile_id === profileId && p.bulan === bulan && p.status === "lunas")
    );
  }

  // Total lunas cells & tunggakan estimate for current year
  const memberList = members || [];
  let totalSelLunas = 0;
  for (const m of memberList) {
    for (let b = 1; b <= 12; b++) {
      if (isBulanLunas(m.id, b) || hasAnyPaidInMonth(m.id, b)) totalSelLunas++;
    }
  }
  const totalSel = memberList.length * 12;
  const pctLunas = totalSel > 0 ? Math.round((totalSelLunas / totalSel) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-[var(--text)]">
            Sumber Dana, Target & Iuran
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Pantau penyimpanan kas, progres target kegiatan kelas, dan checklist iuran Jan–Des {tahun}
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 shadow-soft self-start">
          <Link
            href={`/iuran?tahun=${tahun - 1}`}
            className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-jungle-50 dark:hover:bg-jungle-800/60"
            aria-label="Tahun sebelumnya"
          >
            <ChevronLeftIcon className="w-4 h-4" />
          </Link>
          <span className="min-w-[70px] text-center text-sm font-bold">{tahun}</span>
          <Link
            href={`/iuran?tahun=${tahun + 1}`}
            className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-jungle-50 dark:hover:bg-jungle-800/60"
            aria-label="Tahun berikutnya"
          >
            <ChevronRightIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {pesanError && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm px-4 py-3">
          {pesanError}
        </div>
      )}

      {/* SECTION 1: DAFTAR SUMBER DANA (ACCOUNTS) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-xl bg-jungle-100 dark:bg-jungle-800/80 text-jungle-700 dark:text-jungle-200 flex items-center justify-center">
              <WalletIcon className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-bold font-display text-base">Daftar Sumber Dana</h2>
              <p className="text-[11px] text-[var(--text-muted)]">Total Kas Aktif: {formatRupiah(saldoKasTotal)}</p>
            </div>
          </div>

          {bisaEdit && !accountsMissing && (
            <details className="relative">
              <summary className="btn-outline text-xs py-1.5 px-3 cursor-pointer list-none">
                + Tambah Sumber Dana
              </summary>
              <form
                action={tambahAkunAction}
                className="mt-2 card-elevated p-4 space-y-2.5 w-72 sm:w-80 sm:absolute sm:right-0 z-20"
              >
                <p className="text-xs font-bold">Sumber Dana Baru</p>
                <input name="nama" placeholder="cth: Uang Tunai di Bendahara" className="input-field text-xs" maxLength={100} required />
                <select name="tipe" className="input-field text-xs">
                  <option value="tunai">Uang Tunai</option>
                  <option value="ewallet">E-Wallet (DANA/GoPay/OVO)</option>
                  <option value="bank">Rekening Bank Kelas</option>
                </select>
                <input name="saldo_awal" type="number" min={0} placeholder="Saldo awal (Rp)" defaultValue={0} className="input-field text-xs" />
                <input name="nomor_referensi" placeholder="No. rek / catatan (opsional)" className="input-field text-xs" maxLength={60} />
                <button type="submit" className="btn-primary w-full text-xs py-2">Simpan Sumber Dana</button>
              </form>
            </details>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.length > 0 ? (
            accounts.map((acc) => {
              const Icon = acc.tipe === "bank" ? BankIcon : WalletIcon;
              const badgeColor =
                acc.tipe === "bank"
                  ? "bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300"
                  : acc.tipe === "ewallet"
                    ? "bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300"
                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300";
              return (
                <div key={acc.id} className="card p-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className={`h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 ${badgeColor}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{acc.nama}</p>
                      <p className="text-[11px] text-[var(--text-muted)] capitalize">
                        {acc.tipe === "ewallet" ? "E-Wallet" : acc.tipe}
                        {acc.nomor_referensi ? ` · ${acc.nomor_referensi}` : ""}
                      </p>
                      <p className="text-lg font-extrabold font-display text-jungle-700 dark:text-jungle-200 mt-1.5">
                        {formatRupiah(saldoAkun(acc))}
                      </p>
                    </div>
                  </div>
                  {isAdmin && (
                    <form action={hapusAkunAction}>
                      <input type="hidden" name="id" value={acc.id} />
                      <button
                        type="submit"
                        className="text-[11px] text-rose-500 hover:underline font-medium"
                        title="Hapus sumber dana"
                      >
                        Hapus
                      </button>
                    </form>
                  )}
                </div>
              );
            })
          ) : (
            <>
              <div className="card p-4 flex items-start gap-3">
                <div className="h-11 w-11 rounded-2xl bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <WalletIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">Uang Tunai di Bendahara</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Saldo utama saat ini</p>
                  <p className="text-lg font-extrabold font-display text-jungle-700 dark:text-jungle-200 mt-1.5">
                    {formatRupiah(saldoKasTotal)}
                  </p>
                </div>
              </div>
              <div className="card p-4 flex items-start gap-3 border-dashed">
                <div className="h-11 w-11 rounded-2xl bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                  <BankIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">E-Wallet / Rekening Kelas</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {accountsMissing
                      ? "Jalankan schema.sql terbaru untuk kelola multi-akun"
                      : "Belum ditambahkan oleh Bendahara/Admin"}
                  </p>
                  <p className="text-lg font-extrabold font-display text-[var(--text-muted)] mt-1.5">
                    Rp 0
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* SECTION 2: TARGET DANA KELAS (SAVINGS / GOALS) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-xl bg-ember-100 dark:bg-ember-600/20 text-amber-700 dark:text-ember-300 flex items-center justify-center">
              <TargetIcon className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-bold font-display text-base">Target Dana Kelas</h2>
              <p className="text-[11px] text-[var(--text-muted)]">Progres tabungan kegiatan & acara kelas</p>
            </div>
          </div>

          {bisaEdit && !goalsMissing && (
            <details className="relative">
              <summary className="btn-outline text-xs py-1.5 px-3 cursor-pointer list-none">
                + Tambah Target
              </summary>
              <form
                action={tambahGoalAction}
                className="mt-2 card-elevated p-4 space-y-2.5 w-72 sm:w-80 sm:absolute sm:right-0 z-20"
              >
                <p className="text-xs font-bold">Target Kegiatan Baru</p>
                <input name="nama" placeholder="cth: Dana Classmeet" className="input-field text-xs" maxLength={120} required />
                <input name="target_nominal" type="number" min={1} placeholder="Target akhir (Rp)" className="input-field text-xs" required />
                <input name="terkumpul_nominal" type="number" min={0} defaultValue={0} placeholder="Sudah terkumpul (Rp)" className="input-field text-xs" />
                <div className="flex gap-2 items-center">
                  <input name="deadline" type="date" className="input-field text-xs flex-1" />
                  <input name="warna" type="color" defaultValue="#3e7d26" className="h-9 w-11 rounded-lg border border-[var(--border)] cursor-pointer bg-transparent" title="Warna indikator" />
                </div>
                <button type="submit" className="btn-primary w-full text-xs py-2">Simpan Target</button>
              </form>
            </details>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {goals.length > 0 ? (
            goals.map((g) => {
              const target = Number(g.target_nominal) || 1;
              const terkumpul = Number(g.terkumpul_nominal) || 0;
              const pct = Math.round((terkumpul / target) * 100);
              return (
                <div key={g.id} className="card p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-4">
                    <CircularProgress percent={pct} size={68} stroke={7} color={g.warna || "#3e7d26"} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold truncate">{g.nama}</p>
                      <p className="text-xs font-extrabold text-jungle-700 dark:text-jungle-200 mt-1">
                        {formatRupiah(terkumpul)}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        dari target {formatRupiah(target)}
                        {g.deadline ? ` · ${g.deadline}` : ""}
                      </p>
                    </div>
                  </div>
                  {bisaEdit && (
                    <div className="pt-2.5 border-t border-[var(--border)] flex items-center gap-2">
                      <form action={updateGoalProgressAction} className="flex gap-1.5 flex-1">
                        <input type="hidden" name="id" value={g.id} />
                        <input
                          name="terkumpul_nominal"
                          type="number"
                          min={0}
                          defaultValue={terkumpul}
                          className="input-field text-xs py-1.5"
                          aria-label="Update nominal terkumpul"
                        />
                        <button type="submit" className="btn-outline text-xs py-1.5 px-2.5 shrink-0">
                          Update
                        </button>
                      </form>
                      {isAdmin && (
                        <form action={hapusGoalAction}>
                          <input type="hidden" name="id" value={g.id} />
                          <button type="submit" className="text-[11px] text-rose-500 hover:underline px-1">
                            Hapus
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            [
              { nama: "Dana Classmeet", pct: 65, color: "#5ea330", note: "Contoh target kegiatan" },
              { nama: "Study Tour", pct: 30, color: "#0ea5e9", note: "Contoh target kegiatan" },
              { nama: "Perpisahan Kelas", pct: 15, color: "#f4a924", note: "Contoh target kegiatan" }
            ].map((demo) => (
              <div key={demo.nama} className="card p-4 border-dashed flex items-center gap-4 opacity-85">
                <CircularProgress percent={demo.pct} size={64} stroke={6} color={demo.color} />
                <div>
                  <p className="text-sm font-bold">{demo.nama}</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    {goalsMissing
                      ? "Jalankan schema.sql terbaru untuk menyimpan target"
                      : `${demo.note} — tambahkan target asli di atas`}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* SECTION 3: TABEL CHECKLIST IURAN (JANUARI - DESEMBER) */}
      <section className="card overflow-hidden">
        <div className="p-5 border-b border-[var(--border)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="font-bold font-display text-lg">
              Checklist Iuran Bulanan — {tahun}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Nominal saat ini: <strong className="text-[var(--text)]">{formatRupiah(nominalIuran)}/bulan</strong> · Terpenuhi{" "}
              <strong className="text-emerald-600 dark:text-emerald-400">{totalSelLunas}/{totalSel} ({pctLunas}%)</strong>
            </p>
          </div>

          {bisaEdit && (
            <form action={updateMasterKasAction} className="flex flex-wrap items-end gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  Frekuensi
                </label>
                <select name="frekuensi" defaultValue={setting?.frekuensi || "bulanan"} className="input-field text-xs py-2 w-32">
                  <option value="bulanan">Bulanan</option>
                  <option value="mingguan">Mingguan</option>
                  <option value="insidental">Insidental</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  Nominal (Rp)
                </label>
                <input
                  name="nominal"
                  type="number"
                  min={1}
                  max={1000000000}
                  defaultValue={nominalIuran}
                  className="input-field text-xs py-2 w-32"
                  required
                />
              </div>
              <button type="submit" className="btn-primary text-xs py-2">
                Simpan Nominal
              </button>
            </form>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[var(--surface-muted)] text-[var(--text-muted)] uppercase tracking-wider">
                <th className="sticky left-0 z-10 bg-[var(--surface-muted)] p-3 text-left font-bold min-w-[180px] border-r border-[var(--border)]">
                  Nama Siswa
                </th>
                {NAMA_BULAN.map((b) => (
                  <th key={b} className="p-2.5 text-center font-bold min-w-[54px]">
                    {b.slice(0, 3)}
                  </th>
                ))}
                <th className="p-3 text-center font-bold min-w-[70px]">Lunas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {memberList.length === 0 ? (
                <tr>
                  <td colSpan={14} className="p-8 text-center text-[var(--text-muted)]">
                    Belum ada data member aktif.
                  </td>
                </tr>
              ) : (
                memberList.map((m) => {
                  let countLunas = 0;
                  return (
                    <tr key={m.id} className="hover:bg-jungle-50/40 dark:hover:bg-jungle-800/25 transition-colors">
                      <td className="sticky left-0 z-10 bg-[var(--surface)] p-3 font-semibold text-[var(--text)] border-r border-[var(--border)]">
                        <p className="truncate max-w-[190px]">{m.full_name}</p>
                        <p className="text-[10px] font-normal text-[var(--text-muted)]">NIS {m.nis}</p>
                      </td>
                      {NAMA_BULAN.map((bName, idx) => {
                        const bulanNum = idx + 1;
                        const lunas = isBulanLunas(m.id, bulanNum) || hasAnyPaidInMonth(m.id, bulanNum);
                        if (lunas) countLunas++;
                        return (
                          <td key={bName} className="p-2 text-center">
                            {bisaEdit ? (
                              <form action={togglePembayaranAction}>
                                <input type="hidden" name="profile_id" value={m.id} />
                                <input type="hidden" name="tahun" value={tahun} />
                                <input type="hidden" name="bulan" value={bulanNum} />
                                <input type="hidden" name="minggu" value={1} />
                                <input type="hidden" name="status_baru" value={lunas ? "belum_lunas" : "lunas"} />
                                <button
                                  type="submit"
                                  title={`${m.full_name} — ${bName} ${tahun}: ${lunas ? "Lunas (klik untuk batal)" : "Belum (klik untuk lunas)"}`}
                                  className={`mx-auto h-8 w-8 rounded-xl flex items-center justify-center transition-all active:scale-90 ${
                                    lunas
                                      ? "bg-emerald-500 text-white shadow-sm hover:bg-emerald-600"
                                      : "border border-dashed border-[var(--border)] text-[var(--text-muted)] hover:border-jungle-500 hover:bg-jungle-50 dark:hover:bg-jungle-800/60"
                                  }`}
                                >
                                  {lunas ? <CheckIcon className="w-4 h-4" /> : <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />}
                                </button>
                              </form>
                            ) : (
                              <span
                                className={`mx-auto h-7 w-7 rounded-xl inline-flex items-center justify-center ${
                                  lunas
                                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                                    : "bg-rose-50 text-rose-400 dark:bg-rose-950/40"
                                }`}
                                title={lunas ? "Lunas" : "Belum Lunas"}
                              >
                                {lunas ? <CheckIcon className="w-3.5 h-3.5" /> : "–"}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="p-3 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            countLunas === 12
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                              : countLunas > 0
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300"
                                : "bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300"
                          }`}
                        >
                          {countLunas}/12
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {bisaEdit && (
          <div className="px-5 py-3 bg-[var(--surface-muted)] border-t border-[var(--border)] text-[11px] text-[var(--text-muted)]">
            Setiap checklist bulan yang ditandai <strong>Lunas</strong> otomatis menambah saldo kas dan tercatat di{" "}
            <Link href="/transaksi" className="text-jungle-600 dark:text-jungle-300 font-semibold hover:underline">
              Riwayat Transaksi
            </Link>.
          </div>
        )}
      </section>
    </div>
  );
}
