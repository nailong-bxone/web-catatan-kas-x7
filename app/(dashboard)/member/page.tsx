import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile, requireRole } from "@/lib/auth";
import {
  addMemberAction, updateMemberAction, toggleStatusMemberAction,
  softDeleteMemberAction, resetPasswordAction
} from "./actions";
import Image from "next/image";

const PESAN_ERROR: Record<string, string> = {
  form_kosong: "Semua kolom wajib diisi.",
  username_tidak_valid: "Username hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung (3–32 karakter).",
  password_terlalu_pendek: "Password minimal 6 karakter.",
  role_tidak_valid: "Role tidak valid.",
  tipe_file_tidak_diizinkan: "Format foto tidak diizinkan (hanya JPG, PNG, WebP, atau GIF).",
  file_terlalu_besar: "Ukuran foto maksimal 2 MB.",
  gagal_upload_foto: "Gagal mengunggah foto profil.",
  gagal_buat_akun: "Gagal membuat akun (username/email mungkin sudah digunakan).",
  gagal_simpan_profil: "Gagal menyimpan profil (username atau NIS mungkin sudah digunakan).",
  gagal_update_member: "Gagal memperbarui data member.",
  gagal_hapus_member: "Gagal menghapus member.",
  gagal_reset_password: "Gagal mereset password.",
  data_tidak_valid: "Data yang dikirim tidak valid.",
  tidak_bisa_nonaktifkan_diri: "Tidak dapat menonaktifkan akun Anda sendiri.",
  tidak_bisa_hapus_diri: "Tidak dapat menghapus akun Anda sendiri."
};

export default async function MemberPage({ searchParams }: { searchParams: { error?: string } }) {
  const profile = await getCurrentProfile();
  // Manajemen akun user khusus Admin (Bendahara & Anggota tidak punya akses)
  requireRole(profile, ["admin"]);

  const supabase = await createClient();

  const { data: members } = await supabase
    .from("profiles").select("*").is("deleted_at", null).order("created_at", { ascending: false });

  const isAdmin = true;
  const bisaEdit = true;
  const pesanError = searchParams.error ? PESAN_ERROR[searchParams.error] || "Terjadi kesalahan." : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold font-display text-[var(--text)]">Daftar Member</h1>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">Kelola akun siswa, role akses, dan status keanggotaan kelas</p>
        </div>
      </div>

      {pesanError && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {pesanError}
        </p>
      )}

      {isAdmin && (
        <details className="card p-4">
          <summary className="cursor-pointer font-semibold text-jungle-700 dark:text-jungle-200">➕ Tambah Member Baru</summary>
          <form action={addMemberAction} encType="multipart/form-data" className="grid md:grid-cols-2 gap-3 mt-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Nama Lengkap</label>
              <input name="full_name" className="input-field" maxLength={120} required />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">NIS</label>
              <input name="nis" className="input-field" maxLength={32} required />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Username (untuk login)</label>
              <input name="username" className="input-field" minLength={3} maxLength={32} pattern="[a-zA-Z0-9._-]+" required />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Password Awal</label>
              <input name="password" type="password" className="input-field" required minLength={6} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Role</label>
              <select name="role" className="input-field">
                <option value="anggota">Anggota</option>
                <option value="bendahara">Bendahara</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Foto Profil (opsional, maks. 2 MB)</label>
              <input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="input-field" />
            </div>
            <div className="md:col-span-2">
              <button className="btn-primary">Simpan Member</button>
            </div>
          </form>
        </details>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left bg-jungle-50 dark:bg-jungle-800 text-jungle-700 dark:text-jungle-200">
              <th className="p-3">Foto</th>
              <th className="p-3">Nama Lengkap</th>
              <th className="p-3">Username</th>
              <th className="p-3">NIS</th>
              <th className="p-3">Role</th>
              <th className="p-3">Status</th>
              {bisaEdit && <th className="p-3">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {(members || []).map((m) => (
              <tr key={m.id} className="border-t border-jungle-100 dark:border-jungle-800">
                <td className="p-3">
                  <div className="h-9 w-9 rounded-full bg-jungle-100 dark:bg-jungle-700 overflow-hidden flex items-center justify-center text-xs font-bold text-jungle-700 dark:text-jungle-100">
                    {m.photo_url ? (
                      <Image src={m.photo_url} alt={m.full_name} width={36} height={36} className="object-cover h-9 w-9" />
                    ) : (m.full_name?.[0] || "?")}
                  </div>
                </td>
                <td className="p-3 font-medium">{m.full_name}</td>
                <td className="p-3">{m.username}</td>
                <td className="p-3">{m.nis}</td>
                <td className="p-3 capitalize">{m.role}</td>
                <td className="p-3">
                  <span className={m.status === "aktif" ? "badge-lunas" : "badge-belum"}>{m.status}</span>
                </td>
                {bisaEdit && (
                  <td className="p-3">
                    <details>
                      <summary className="cursor-pointer text-jungle-600 dark:text-jungle-300 underline text-xs">Kelola</summary>
                      <div className="mt-2 space-y-2 w-64">
                        <form action={updateMemberAction} encType="multipart/form-data" className="space-y-1">
                          <input type="hidden" name="id" value={m.id} />
                          <input name="full_name" defaultValue={m.full_name} className="input-field text-xs" maxLength={120} required />
                          <input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="input-field text-xs" />
                          <button className="btn-outline text-xs w-full py-1.5">Simpan Perubahan</button>
                        </form>

                        {isAdmin && (
                          <>
                            <form action={toggleStatusMemberAction}>
                              <input type="hidden" name="id" value={m.id} />
                              <input type="hidden" name="status_baru" value={m.status === "aktif" ? "nonaktif" : "aktif"} />
                              <button className="btn-accent text-xs w-full py-1.5">
                                {m.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}
                              </button>
                            </form>
                            <form action={resetPasswordAction} className="flex gap-1">
                              <input type="hidden" name="id" value={m.id} />
                              <input name="password_baru" type="password" minLength={6} placeholder="Password baru" className="input-field text-xs" required />
                              <button className="btn-outline text-xs px-2">Reset</button>
                            </form>
                            <form action={softDeleteMemberAction}>
                              <input type="hidden" name="id" value={m.id} />
                              <button className="text-xs w-full py-1.5 rounded-xl bg-red-500 text-white font-semibold hover:bg-red-600">
                                🗑️ Hapus (ke Trash)
                              </button>
                            </form>
                          </>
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
