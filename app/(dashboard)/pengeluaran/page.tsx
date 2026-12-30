import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import ReceiptOcrInput from "@/components/ReceiptOcrInput";
import {
  tambahPengeluaranAction,
  editPengeluaranAction,
  approvePengeluaranAction,
  hapusPengeluaranAction
} from "./actions";
import { formatRupiah } from "@/lib/utils";

const KATEGORI = ["Fotokopi", "Kebersihan", "Acara/Event", "Jenguk Sakit", "Perlengkapan", "Konsumsi", "Lainnya"];

const PESAN_ERROR: Record<string, string> = {
  data_tidak_valid: "Data pengeluaran tidak valid. Pastikan nominal lebih dari 0 dan tanggal benar.",
  tipe_file_tidak_diizinkan: "Format bukti tidak diizinkan (hanya JPG, PNG, WebP, GIF, atau PDF).",
  file_terlalu_besar: "Ukuran file bukti maksimal 5 MB.",
  gagal_upload_bukti: "Gagal mengunggah file bukti.",
  gagal_simpan: "Gagal menyimpan data pengeluaran.",
  gagal_approve: "Gagal memproses persetujuan pengeluaran.",
  gagal_hapus: "Gagal menghapus pengeluaran.",
  tidak_bisa_approve_sendiri: "Bendahara tidak dapat menyetujui pengajuan miliknya sendiri."
};

export default async function PengeluaranPage({ searchParams }: { searchParams: { error?: string } }) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const { data: rows } = await supabase
    .from("expenses")
    .select("*")
    .is("deleted_at", null)
    .order("tanggal", { ascending: false })
    .limit(100);

  const isAdmin = profile.role === "admin";
  const bisaTambah = isAdmin || profile.role === "bendahara";
  const bisaKelola = isAdmin; // Bendahara HANYA boleh menambah, tidak bisa edit/approve/hapus riwayat
  const pesanError = searchParams.error ? PESAN_ERROR[searchParams.error] || "Terjadi kesalahan." : null;

  const totalApproved = (rows || [])
    .filter((r) => r.status === "approved")
    .reduce((s, r) => s + Number(r.nominal), 0);
  const pendingList = (rows || []).filter((r) => r.status === "pending");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-[var(--text)]">Manajemen Pengeluaran</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {isAdmin
              ? "Akses penuh: tambah, setujui, edit, dan hapus pengeluaran beserta hasil OCR struk"
              : bisaTambah
                ? "Mode Bendahara: hanya dapat menambah pengeluaran baru & scan OCR struk (riwayat tidak dapat diubah/dihapus)"
                : "Mode Anggota: hanya lihat transparansi pengeluaran beserta bukti struknya"}
          </p>
        </div>
        <div className="card px-4 py-2.5 text-sm">
          Total Disetujui:{" "}
          <span className="font-extrabold text-rose-600 dark:text-rose-400">
            {formatRupiah(totalApproved)}
          </span>
        </div>
      </div>

      {pesanError && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm px-4 py-3">
          {pesanError}
        </div>
      )}

      {bisaTambah && (
        <details className="card p-5" open={profile.role === "bendahara"}>
          <summary className="cursor-pointer font-bold text-jungle-700 dark:text-jungle-200">
            + Ajukan Pengeluaran Baru (Upload & OCR Struk)
          </summary>
          <form action={tambahPengeluaranAction} encType="multipart/form-data" className="space-y-4 mt-4">
            <div className="grid md:grid-cols-4 gap-3">
              <select name="kategori" className="input-field">
                {KATEGORI.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <input
                name="deskripsi"
                placeholder="Judul / ringkasan pengeluaran"
                className="input-field md:col-span-2"
                maxLength={300}
                required
              />
              <input
                name="nominal"
                type="number"
                min={1}
                max={1000000000}
                placeholder="Nominal (Rp)"
                className="input-field"
                required
              />
              <input
                name="tanggal"
                type="date"
                defaultValue={new Date().toISOString().slice(0, 10)}
                className="input-field"
                required
              />
            </div>

            <ReceiptOcrInput />

            <div className="flex items-center justify-between flex-wrap gap-3">
              <p className="text-xs text-[var(--text-muted)]">
                Pengeluaran di atas Rp 100.000 otomatis berstatus <em>pending</em> dan menunggu persetujuan Administrator.
              </p>
              <button type="submit" className="btn-primary">
                Simpan Pengeluaran
              </button>
            </div>
          </form>
        </details>
      )}

      {bisaKelola && pendingList.length > 0 && (
        <div className="card p-5">
          <p className="font-bold mb-3 text-[var(--text)]">Menunggu Persetujuan Administrator</p>
          <div className="space-y-2.5">
            {pendingList.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between flex-wrap gap-3 border border-ember-300 bg-ember-50 dark:bg-ember-600/10 rounded-2xl p-3.5"
              >
                <div className="text-sm">
                  <p className="font-semibold">
                    {r.deskripsi} — {formatRupiah(r.nominal)}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {r.kategori} · {r.tanggal}
                  </p>
                </div>
                <div className="flex gap-2">
                  <form action={approvePengeluaranAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="keputusan" value="approved" />
                    <button className="btn-primary text-xs py-1.5 px-3">Approve</button>
                  </form>
                  <form action={approvePengeluaranAction}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="keputusan" value="ditolak" />
                    <button className="btn-danger text-xs py-1.5 px-3">Tolak</button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-5">
        <p className="font-bold font-display text-base mb-4 text-[var(--text)]">
          Riwayat Semua Pengeluaran
        </p>
        <div className="divide-y divide-[var(--border)]">
          {(rows || []).map((r: any) => (
            <div key={r.id} className="py-3.5 flex items-start justify-between gap-3 flex-wrap">
              <div className="space-y-1 flex-1 min-w-[220px]">
                <p className="text-sm font-semibold">
                  {r.deskripsi}{" "}
                  <span
                    className={
                      r.status === "approved"
                        ? "badge-lunas ml-1"
                        : r.status === "pending"
                          ? "badge-pending ml-1"
                          : "badge-belum ml-1"
                    }
                  >
                    {r.status}
                  </span>
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  {r.kategori} · {r.tanggal} ·{" "}
                  <strong className="text-rose-600 dark:text-rose-400">
                    {formatRupiah(r.nominal)}
                  </strong>
                </p>
                {r.ocr_text && (
                  <details className="mt-1.5">
                    <summary className="cursor-pointer text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text)]">
                      Lihat teks hasil scan struk (OCR)
                    </summary>
                    <pre className="mt-1.5 whitespace-pre-wrap rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] p-2.5 text-[11px] font-mono text-[var(--text)]">
                      {r.ocr_text}
                    </pre>
                  </details>
                )}
                {r.bukti_url && (
                  <a
                    href={r.bukti_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs font-semibold text-jungle-600 dark:text-jungle-300 underline mt-1"
                  >
                    Lihat foto bukti/nota asli
                  </a>
                )}
              </div>

              {bisaKelola && (
                <details>
                  <summary className="cursor-pointer text-xs underline text-jungle-600 dark:text-jungle-300">
                    Kelola
                  </summary>
                  <div className="mt-2 space-y-2 w-60">
                    <form action={editPengeluaranAction} className="space-y-1.5">
                      <input type="hidden" name="id" value={r.id} />
                      <input
                        name="deskripsi"
                        defaultValue={r.deskripsi}
                        maxLength={300}
                        className="input-field text-xs"
                        required
                      />
                      <input
                        name="nominal"
                        type="number"
                        min={1}
                        max={1000000000}
                        defaultValue={r.nominal}
                        className="input-field text-xs"
                        required
                      />
                      <input name="tanggal" type="date" defaultValue={r.tanggal} className="input-field text-xs" />
                      <input name="kategori" defaultValue={r.kategori} className="input-field text-xs" />
                      <button className="btn-outline text-xs w-full py-1.5">Simpan Perubahan</button>
                    </form>
                    <form action={hapusPengeluaranAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <button className="btn-danger text-xs w-full py-1.5">
                        Hapus (ke Trash)
                      </button>
                    </form>
                  </div>
                </details>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
