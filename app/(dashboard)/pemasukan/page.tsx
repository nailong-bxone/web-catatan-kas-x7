import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { tambahPemasukanAction, editPemasukanAction, hapusPemasukanAction } from "./actions";
import { formatRupiah } from "@/lib/utils";

const PESAN_ERROR: Record<string, string> = {
  data_tidak_valid: "Data pemasukan tidak valid. Pastikan sumber terisi, nominal lebih dari 0, dan tanggal benar.",
  gagal_simpan: "Gagal menyimpan data pemasukan.",
  gagal_hapus: "Gagal menghapus data pemasukan."
};

export default async function PemasukanPage({ searchParams }: { searchParams: { error?: string } }) {
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  const { data: rows } = await supabase
    .from("income").select("*").is("deleted_at", null).order("tanggal", { ascending: false }).limit(100);

  const isAdmin = profile.role === "admin";
  const bisaTambah = isAdmin || profile.role === "bendahara";
  const bisaKelola = isAdmin; // Bendahara tidak boleh mengedit/menghapus riwayat tersimpan
  const total = (rows || []).reduce((s, r) => s + Number(r.nominal), 0);
  const pesanError = searchParams.error ? PESAN_ERROR[searchParams.error] || "Terjadi kesalahan." : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-[var(--text)]">Pencatatan Pemasukan</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {isAdmin
              ? "Akses penuh: tambah, edit, dan hapus pemasukan kas kelas"
              : bisaTambah
                ? "Mode Bendahara: hanya dapat menambah pemasukan baru (riwayat tersimpan tidak dapat diubah/dihapus)"
                : "Mode Anggota: hanya lihat transparansi pemasukan"}
          </p>
        </div>
        <div className="card px-4 py-2.5 text-sm">
          Total: <span className="font-extrabold text-emerald-600 dark:text-emerald-400">{formatRupiah(total)}</span>
        </div>
      </div>

      {pesanError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {pesanError}
        </p>
      )}

      {bisaTambah && (
        <details className="card p-4">
          <summary className="cursor-pointer font-semibold text-jungle-700 dark:text-jungle-200">➕ Tambah Pemasukan</summary>
          <form action={tambahPemasukanAction} className="grid md:grid-cols-4 gap-3 mt-4">
            <input name="sumber" placeholder="Sumber / keterangan" maxLength={200} className="input-field md:col-span-2" required />
            <select name="kategori" className="input-field">
              <option>Iuran Kas</option>
              <option>Sumbangan</option>
              <option>Dana Acara</option>
              <option>Lainnya</option>
            </select>
            <input name="nominal" type="number" min={1} max={1000000000} placeholder="Nominal" className="input-field" required />
            <input name="tanggal" type="date" className="input-field" required />
            <button className="btn-primary md:col-start-4">Simpan</button>
          </form>
        </details>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left bg-[var(--surface-muted)] text-[var(--text-muted)] text-xs uppercase tracking-wider">
              <th className="p-3 font-bold">Tanggal</th>
              <th className="p-3 font-bold">Sumber</th>
              <th className="p-3 font-bold">Kategori</th>
              <th className="p-3 font-bold">Nominal</th>
              {bisaKelola && <th className="p-3 font-bold">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {(rows || []).map((r) => (
              <tr key={r.id} className="border-t border-jungle-100 dark:border-jungle-800">
                <td className="p-3">{r.tanggal}</td>
                <td className="p-3">{r.sumber}</td>
                <td className="p-3">{r.kategori}</td>
                <td className="p-3 font-medium text-jungle-700 dark:text-jungle-200">{formatRupiah(r.nominal)}</td>
                {bisaKelola && (
                  <td className="p-3">
                    <details>
                      <summary className="cursor-pointer text-xs underline text-jungle-600 dark:text-jungle-300">Kelola</summary>
                      <div className="mt-2 space-y-2 w-56">
                        <form action={editPemasukanAction} className="space-y-1">
                          <input type="hidden" name="id" value={r.id} />
                          <input name="sumber" defaultValue={r.sumber} maxLength={200} className="input-field text-xs" required />
                          <input name="nominal" type="number" min={1} max={1000000000} defaultValue={r.nominal} className="input-field text-xs" required />
                          <input name="tanggal" type="date" defaultValue={r.tanggal} className="input-field text-xs" />
                          <input name="kategori" defaultValue={r.kategori} className="input-field text-xs" />
                          <button className="btn-outline text-xs w-full py-1.5">Simpan</button>
                        </form>
                        {isAdmin && (
                          <form action={hapusPemasukanAction}>
                            <input type="hidden" name="id" value={r.id} />
                            <button className="text-xs w-full py-1.5 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600">🗑️ Hapus</button>
                          </form>
                        )}
                      </div>
                    </details>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
