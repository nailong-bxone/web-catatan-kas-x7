"use client";
import { useMemo, useState } from "react";
import {
  CATEGORY_LIST,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  ImageIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
  getCategoryMeta
} from "./Icons";
import { formatRupiah } from "@/lib/utils";
import ReceiptOcrInput from "./ReceiptOcrInput";
import { tambahPemasukanAction } from "@/app/(dashboard)/pemasukan/actions";
import { tambahPengeluaranAction } from "@/app/(dashboard)/pengeluaran/actions";
import type { FundAccount } from "@/lib/types";

export interface UnifiedTransaction {
  id: string;
  kind: "income" | "expense";
  title: string;
  ocrText: string | null;
  kategori: string;
  nominal: number;
  tanggal: string; // YYYY-MM-DD
  accountName: string;
  buktiUrl: string | null;
  status: "approved" | "pending" | "ditolak";
}

function formatDayHeader(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

export default function TransactionsClient({
  items,
  accounts,
  bisaEdit,
  initialTags
}: {
  items: UnifiedTransaction[];
  accounts: FundAccount[];
  bisaEdit: boolean;
  initialTags: string[];
}) {
  const [query, setQuery] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>(initialTags);
  const [kindFilter, setKindFilter] = useState<"all" | "income" | "expense">("all");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fabOpen, setFabOpen] = useState(false);
  const [fabKind, setFabKind] = useState<"expense" | "income">("expense");
  const [fabDesc, setFabDesc] = useState("");
  const [fabNominal, setFabNominal] = useState("");

  const todayIso = new Date().toISOString().slice(0, 10);

  function toggleTag(tagKey: string) {
    setSelectedTags((prev) =>
      prev.includes(tagKey) ? prev.filter((t) => t !== tagKey) : [...prev, tagKey]
    );
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((tx) => {
      if (kindFilter !== "all" && tx.kind !== kindFilter) return false;
      const meta = getCategoryMeta(tx.kategori);
      if (selectedTags.length > 0 && !selectedTags.includes(meta.key)) return false;
      if (q) {
        const hay = `${tx.title} ${tx.ocrText || ""} ${tx.kategori} ${meta.label} ${tx.accountName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, query, selectedTags, kindFilter]);

  const totalMasuk = filtered
    .filter((t) => t.kind === "income")
    .reduce((s, t) => s + t.nominal, 0);
  const totalKeluar = filtered
    .filter((t) => t.kind === "expense" && t.status !== "ditolak")
    .reduce((s, t) => s + t.nominal, 0);
  const net = totalMasuk - totalKeluar;

  // Group by date descending
  const grouped = useMemo(() => {
    const map = new Map<string, UnifiedTransaction[]>();
    for (const tx of filtered) {
      const list = map.get(tx.tanggal) || [];
      list.push(tx);
      map.set(tx.tanggal, list);
    }
    return Array.from(map.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Search & Multi-Tag Filter Card */}
      <div className="card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari transaksi, rincian struk, kategori, atau sumber dana…"
              className="input-field pl-10"
            />
          </div>

          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1 self-start sm:self-auto shrink-0">
            {(
              [
                { key: "all", label: "Semua" },
                { key: "income", label: "Masuk" },
                { key: "expense", label: "Keluar" }
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setKindFilter(opt.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  kindFilter === opt.key
                    ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Removable Multi-Tag Filter Pills */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORY_LIST.map((cat) => {
              const active = selectedTags.includes(cat.key);
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => toggleTag(cat.key)}
                  className={active ? "pill-tag-active" : "pill-tag"}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                  {active && <XIcon className="w-3.5 h-3.5 opacity-90" />}
                </button>
              );
            })}
            {(selectedTags.length > 0 || query || kindFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSelectedTags([]);
                  setQuery("");
                  setKindFilter("all");
                }}
                className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline px-2"
              >
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {/* Filter Summary Bar */}
        <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-[var(--text-muted)]">
            Ditemukan <strong className="text-[var(--text)]">{filtered.length}</strong> transaksi
            {selectedTags.length > 0 && (
              <span>
                {" "}
                pada tag <strong>{selectedTags.join(", ")}</strong>
              </span>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              +{formatRupiah(totalMasuk)}
            </span>
            <span className="text-rose-600 dark:text-rose-400 font-bold">
              -{formatRupiah(totalKeluar)}
            </span>
            <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 font-extrabold text-[var(--text)]">
              Net: {net >= 0 ? "+" : ""}
              {formatRupiah(net)}
            </span>
          </div>
        </div>
      </div>

      {/* Grouped Transactions List by Date */}
      {grouped.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-3xl mb-2">🧾</p>
          <p className="font-bold text-[var(--text)]">Tidak ada transaksi ditemukan</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Coba ubah kata kunci pencarian atau lepas beberapa tag kategori.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([dateKey, dayItems]) => {
            const dayNet = dayItems.reduce(
              (s, t) => s + (t.kind === "income" ? t.nominal : t.status !== "ditolak" ? -t.nominal : 0),
              0
            );
            return (
              <section key={dateKey} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {formatDayHeader(dateKey)}
                  </h3>
                  <span
                    className={`text-xs font-bold ${
                      dayNet >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {dayNet >= 0 ? "+" : ""}
                    {formatRupiah(dayNet)}
                  </span>
                </div>

                <div className="card divide-y divide-[var(--border)] overflow-hidden">
                  {dayItems.map((tx) => {
                    const meta = getCategoryMeta(tx.kategori);
                    return (
                      <div
                        key={`${tx.kind}-${tx.id}`}
                        className="p-4 flex items-center justify-between gap-3 hover:bg-jungle-50/40 dark:hover:bg-jungle-800/25 transition"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className={`h-11 w-11 rounded-2xl flex items-center justify-center text-lg shrink-0 ${meta.bgClass}`}>
                            {meta.emoji}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="text-sm font-bold text-[var(--text)] truncate">
                                {tx.title}
                              </p>
                              {tx.status === "pending" && <span className="badge-pending">Pending</span>}
                              {tx.status === "ditolak" && <span className="badge-belum">Ditolak</span>}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap text-[11px] text-[var(--text-muted)] mt-0.5">
                              <span className="font-medium">{meta.label}</span>
                              <span>·</span>
                              <span>{tx.accountName}</span>
                              {tx.buktiUrl && (
                                <>
                                  <span>·</span>
                                  <button
                                    type="button"
                                    onClick={() => setPreviewUrl(tx.buktiUrl)}
                                    className="inline-flex items-center gap-1 font-semibold text-jungle-600 dark:text-jungle-300 hover:underline"
                                  >
                                    <ImageIcon className="w-3.5 h-3.5" />
                                    Bukti Struk
                                  </button>
                                </>
                              )}
                            </div>
                            {tx.ocrText && (
                              <details className="mt-1.5">
                                <summary className="cursor-pointer text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]">
                                  Rincian teks struk (OCR)
                                </summary>
                                <pre className="mt-1 whitespace-pre-wrap rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] p-2.5 text-[11px] font-mono text-[var(--text)]">
                                  {tx.ocrText}
                                </pre>
                              </details>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p
                            className={`text-sm font-extrabold ${
                              tx.kind === "income"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {tx.kind === "income" ? "+" : "-"}
                            {formatRupiah(tx.nominal)}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)] capitalize">
                            {tx.kind === "income" ? "Pemasukan" : "Pengeluaran"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Receipt Preview Modal */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="card-elevated max-w-2xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
              <p className="font-bold text-sm">Bukti Struk / Nota Transaksi</p>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-jungle-50 dark:hover:bg-jungle-800"
                aria-label="Tutup pratinjau"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex flex-col items-center gap-3 bg-[var(--surface-muted)]">
              {previewUrl.toLowerCase().includes(".pdf") ? (
                <p className="text-sm text-[var(--text-muted)] py-8 text-center">
                  Bukti transaksi ini berformat PDF. Klik tombol di bawah untuk membukanya.
                </p>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Bukti transaksi"
                  className="max-h-[65vh] rounded-xl object-contain"
                />
              )}
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary text-xs py-2"
              >
                Buka File Asli di Tab Baru
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button (FAB +) — Admin & Bendahara Only */}
      {bisaEdit && (
        <>
          <button
            type="button"
            onClick={() => setFabOpen(true)}
            className="fixed bottom-20 lg:bottom-8 right-5 lg:right-8 z-40 h-14 w-14 rounded-2xl bg-gradient-to-br from-jungle-500 to-jungle-700 text-white shadow-fab flex items-center justify-center hover:scale-105 active:scale-95 transition-all"
            aria-label="Catat transaksi baru"
            title="Catat pemasukan atau pengeluaran baru"
          >
            <PlusIcon className="w-7 h-7" />
          </button>

          {fabOpen && (
            <div
              className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
              onClick={() => setFabOpen(false)}
            >
              <div
                className="card-elevated w-full sm:max-w-lg rounded-b-none sm:rounded-3xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
                  <p className="font-extrabold font-display text-lg">Catat Transaksi Baru</p>
                  <button
                    type="button"
                    onClick={() => setFabOpen(false)}
                    className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-jungle-50 dark:hover:bg-jungle-800"
                    aria-label="Tutup form"
                  >
                    <XIcon className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  {/* Toggle Pemasukan / Pengeluaran */}
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--surface-muted)] p-1 border border-[var(--border)]">
                    <button
                      type="button"
                      onClick={() => setFabKind("expense")}
                      className={`rounded-lg py-2 text-xs font-bold transition ${
                        fabKind === "expense"
                          ? "bg-rose-500 text-white shadow-sm"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      − Pengeluaran
                    </button>
                    <button
                      type="button"
                      onClick={() => setFabKind("income")}
                      className={`rounded-lg py-2 text-xs font-bold transition ${
                        fabKind === "income"
                          ? "bg-emerald-600 text-white shadow-sm"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      + Pemasukan
                    </button>
                  </div>

                  {fabKind === "expense" ? (
                    <form action={tambahPengeluaranAction} encType="multipart/form-data" className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
                      <input type="hidden" name="redirect_to" value="/transaksi" />
                      <div>
                        <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Deskripsi / Rincian Struk</label>
                        <input
                          name="deskripsi"
                          value={fabDesc}
                          onChange={(e) => setFabDesc(e.target.value)}
                          placeholder="cth: Fotokopi modul matematika 30 lbr"
                          className="input-field"
                          maxLength={300}
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Kategori</label>
                          <select name="kategori" className="input-field">
                            {EXPENSE_CATEGORIES.map((k) => (
                              <option key={k} value={k}>{k}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Nominal (Rp)</label>
                          <input
                            name="nominal"
                            type="number"
                            min={1}
                            max={1000000000}
                            value={fabNominal}
                            onChange={(e) => setFabNominal(e.target.value)}
                            placeholder="25000"
                            className="input-field"
                            required
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Tanggal</label>
                          <input name="tanggal" type="date" defaultValue={todayIso} className="input-field" required />
                        </div>
                        {accounts.length > 0 && (
                          <div>
                            <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Sumber Dana</label>
                            <select name="account_id" className="input-field">
                              <option value="">Kas Utama</option>
                              {accounts.map((a) => (
                                <option key={a.id} value={a.id}>{a.nama}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                      <ReceiptOcrInput
                        onSuggestedDescription={(desc) => {
                          if (!fabDesc.trim()) setFabDesc(desc);
                        }}
                        onSuggestedAmount={(amt) => {
                          if (!fabNominal.trim()) setFabNominal(String(amt));
                        }}
                      />
                      <button type="submit" className="btn-danger w-full py-3">
                        Simpan Pengeluaran
                      </button>
                      <p className="text-[11px] text-center text-[var(--text-muted)]">
                        Nominal di atas Rp 100.000 otomatis berstatus <em>pending</em> menunggu persetujuan.
                      </p>
                    </form>
                  ) : (
                    <form action={tambahPemasukanAction} className="space-y-3">
                      <input type="hidden" name="redirect_to" value="/transaksi" />
                      <div>
                        <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Sumber / Keterangan</label>
                        <input name="sumber" placeholder="cth: Sumbangan acara classmeet" className="input-field" maxLength={200} required />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Kategori</label>
                          <select name="kategori" className="input-field">
                            {INCOME_CATEGORIES.map((k) => (
                              <option key={k} value={k}>{k}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Nominal (Rp)</label>
                          <input name="nominal" type="number" min={1} max={1000000000} placeholder="50000" className="input-field" required />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Tanggal</label>
                          <input name="tanggal" type="date" defaultValue={todayIso} className="input-field" required />
                        </div>
                        {accounts.length > 0 && (
                          <div>
                            <label className="text-xs font-semibold text-[var(--text-muted)] mb-1 block">Masuk ke Sumber Dana</label>
                            <select name="account_id" className="input-field">
                              <option value="">Kas Utama</option>
                              {accounts.map((a) => (
                                <option key={a.id} value={a.id}>{a.nama}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                      <button type="submit" className="btn-primary w-full py-3">
                        Simpan Pemasukan
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
